"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { scanScript } from "@/taxhacker/data/engine";
import { getSeed } from "@/taxhacker/data/seed";
import { freshRun } from "@/taxhacker/data/agents";
import { searchKnowledge } from "@/taxhacker/data/knowledge";
import type {
  AgentId,
  AgentRun,
  AuditEvent,
  Bootstrap,
  DocumentRecord,
  KnowledgeChunk,
  Settings,
} from "@/taxhacker/data/types";

type KnowledgeHit = { chunk: KnowledgeChunk; score: number };

type Store = {
  data: Bootstrap;
  demoOn: boolean;
  demoIndex: number;
  running: AgentId | null;
  knowledgeHits: KnowledgeHit[];
  lastQuery: string;
  querying: boolean;
  setDemoOn: (v: boolean) => void;
  setDemoIndex: (n: number) => void;
  runAgent: (id: AgentId) => Promise<AgentRun>;
  askKnowledge: (q: string) => Promise<KnowledgeHit[]>;
  addUpload: (file: File) => Promise<DocumentRecord>;
  toggleAutomation: (id: string) => void;
  patchSettings: (p: Partial<Settings>) => void;
  reset: () => void;
  scanStatus: "idle" | "running" | "done";
  scanLines: string[];
  runScan: () => void;
};

const Ctx = createContext<Store | null>(null);
const KEY = "taxhacker-demo-v1";

/** Page count read from the raw PDF: the page tree's /Count, else the number of page objects. */
function countPdfPages(buf: ArrayBuffer | null): number | undefined {
  if (!buf) return undefined;
  const raw = new TextDecoder("latin1").decode(buf);
  const counts = [...raw.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)|\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g)].map((m) =>
    Number(m[1] ?? m[2]),
  );
  if (counts.length) return Math.max(...counts);
  const objects = raw.match(/\/Type\s*\/Page(?![a-zA-Z])/g)?.length ?? 0;
  return objects || undefined;
}

function cloneBootstrap(): Bootstrap {
  return structuredClone(getSeed());
}

export function TaxHackerProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Bootstrap>(cloneBootstrap);
  const [demoOn, setDemoOn] = useState(false);
  const [demoIndex, setDemoIndex] = useState(0);
  const [running, setRunning] = useState<AgentId | null>(null);
  const [knowledgeHits, setKnowledgeHits] = useState<KnowledgeHit[]>([]);
  const [lastQuery, setLastQuery] = useState("");
  const [querying, setQuerying] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [scanStatus, setScanStatus] = useState<"idle" | "running" | "done">("idle");
  const [scanLines, setScanLines] = useState<string[]>([]);
  const knowledgeSeq = useRef(0);
  const scanTimers = useRef<number[]>([]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Bootstrap> & { demoOn?: boolean; demoIndex?: number };
        setData((d) => ({ ...d, ...parsed, demo: true, capabilities: d.capabilities }));
        if (typeof parsed.demoOn === "boolean") setDemoOn(parsed.demoOn);
        if (typeof parsed.demoIndex === "number") setDemoIndex(parsed.demoIndex);
      }
    } catch {
      /* keep seed */
    }
    fetch("/api/bootstrap")
      .then((r) => r.json())
      .then((boot: Bootstrap) => {
        setData((d) => ({
          ...d,
          capabilities: boot.capabilities,
          settings: {
            ...d.settings,
            llmEnabled: boot.settings.llmEnabled,
            llmProvider: boot.settings.llmProvider,
            apifyEnabled: boot.settings.apifyEnabled,
          },
        }));
      })
      .catch(() => {
        /* stay on seed */
      });
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ ...data, demoOn, demoIndex }));
    } catch {
      /* ignore quota */
    }
  }, [data, demoOn, demoIndex, hydrated]);

  const pushAudit = useCallback((event: Omit<AuditEvent, "id" | "at">) => {
    const item: AuditEvent = {
      id: `a-${Date.now()}`,
      at: new Date().toISOString(),
      ...event,
    };
    setData((d) => ({ ...d, audit: [item, ...d.audit] }));
  }, []);

  const runAgent = useCallback(
    async (id: AgentId) => {
      let started = false;
      setRunning((current) => {
        if (current) return current;
        started = true;
        return id;
      });
      if (!started) return freshRun(id, "mock");
      const res = await fetch("/api/agents/run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ agent: id }),
      });
      const json = (await res.json()) as AgentRun;
      const run = json?.agent ? json : freshRun(id, "mock");
      setData((d) => ({ ...d, lastRuns: { ...d.lastRuns, [id]: run } }));
      pushAudit({
        actor: id,
        action: `Completed ${run.mode} run`,
        detail: run.headline,
        refs: [run.id],
      });
      setRunning((current) => (current === id ? null : current));
      return run;
    },
    [pushAudit],
  );

  const askKnowledge = useCallback(async (q: string) => {
    const seq = ++knowledgeSeq.current;
    setQuerying(true);
    setLastQuery(q);
    const res = await fetch("/api/knowledge/query", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: q }),
    });
    const json = (await res.json()) as { hits?: KnowledgeHit[] };
    const hits =
      json.hits ??
      searchKnowledge(q, data.knowledge).map((h) => ({ chunk: h.chunk, score: h.score }));
    if (seq !== knowledgeSeq.current) return hits;
    setKnowledgeHits(hits);
    setQuerying(false);
    pushAudit({
      actor: "user",
      action: "Queried knowledge explorer",
      detail: q,
      refs: hits.map((h) => h.chunk.id),
    });
    return hits;
  }, [data.knowledge, pushAudit]);

  const addUpload = useCallback(
    async (file: File) => {
      const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      const isText = !isPdf && (file.type.startsWith("text/") || /\.(csv|tsv|txt|json|md|xml)$/i.test(file.name));
      const text = isText && file.size < 400_000 ? await file.text().catch(() => "") : "";
      const pages = isPdf && file.size < 20_000_000 ? countPdfPages(await file.arrayBuffer().catch(() => null)) : undefined;
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: file.name, size: file.size, type: file.type, text: text.slice(0, 8000), pages }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || "Upload failed");
      }
      const doc = (await res.json()) as DocumentRecord;
      setData((d) => ({
        ...d,
        documents: [doc, ...d.documents],
        connectors: d.connectors.map((c) =>
          c.id === "upload" ? { ...c, lastSync: doc.receivedAt, status: "connected" } : c,
        ),
      }));
      pushAudit({
        actor: "user",
        action: "Uploaded a file",
        detail: `${doc.name} · session only, not persisted.`,
        refs: [doc.id],
      });
      return doc;
    },
    [pushAudit],
  );

  const toggleAutomation = useCallback((id: string) => {
    setData((d) => {
      const current = d.automations.find((a) => a.id === id);
      const enabled = !current?.enabled;
      const item: AuditEvent = {
        id: `a-${Date.now()}`,
        at: new Date().toISOString(),
        actor: "user",
        action: enabled ? `Enabled ${current?.name}` : `Paused ${current?.name}`,
        detail: enabled ? "Will run on the next cadence." : "Paused in this session.",
        refs: [id],
      };
      return {
        ...d,
        automations: d.automations.map((a) => (a.id === id ? { ...a, enabled } : a)),
        audit: [item, ...d.audit],
      };
    });
  }, []);

  const patchSettings = useCallback((p: Partial<Settings>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...p } }));
  }, []);

  const runScan = useCallback(() => {
    scanTimers.current.forEach((id) => window.clearTimeout(id));
    scanTimers.current = [];
    setScanStatus("running");
    setScanLines([]);
    scanScript.forEach((line, index) => {
      const timer = window.setTimeout(() => {
        setScanLines((prev) => (prev.includes(line) ? prev : [...prev, line]));
        setScanStatus(index === scanScript.length - 1 ? "done" : "running");
      }, 700 * (index + 1));
      scanTimers.current.push(timer);
    });
  }, []);

  const reset = useCallback(() => {
    scanTimers.current.forEach((id) => window.clearTimeout(id));
    scanTimers.current = [];
    setScanStatus("idle");
    setScanLines([]);
    sessionStorage.removeItem(KEY);
    setDemoOn(false);
    setDemoIndex(0);
    setKnowledgeHits([]);
    setLastQuery("");
    setData(cloneBootstrap());
    fetch("/api/bootstrap")
      .then((r) => r.json())
      .then((boot: Bootstrap) => {
        setData((d) => ({
          ...d,
          capabilities: boot.capabilities,
          settings: {
            ...d.settings,
            llmEnabled: boot.settings.llmEnabled,
            llmProvider: boot.settings.llmProvider,
            apifyEnabled: boot.settings.apifyEnabled,
          },
        }));
      })
      .catch(() => {
        /* keep seed */
      });
  }, []);

  const value = useMemo<Store>(
    () => ({
      data,
      demoOn,
      demoIndex,
      running,
      knowledgeHits,
      lastQuery,
      querying,
      setDemoOn,
      setDemoIndex,
      runAgent,
      askKnowledge,
      addUpload,
      toggleAutomation,
      patchSettings,
      reset,
      scanStatus,
      scanLines,
      runScan,
    }),
    [
      data,
      demoOn,
      demoIndex,
      running,
      knowledgeHits,
      lastQuery,
      querying,
      runAgent,
      askKnowledge,
      addUpload,
      toggleAutomation,
      patchSettings,
      reset,
      scanStatus,
      scanLines,
      runScan,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTaxHacker() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTaxHacker must be used inside TaxHackerProvider");
  return ctx;
}
