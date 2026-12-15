"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { thHref } from "@/taxhacker/lib/base";
import { eur, pct, when } from "@/taxhacker/lib/format";
import { useTaxHacker } from "@/taxhacker/state/store";
import { JsonPanel, PageTitle, RiskChip, StatusChip } from "@/taxhacker/components/ui-bits";
import type { AgentId } from "@/taxhacker/data/types";

export function AgentsIndexView() {
  const { data } = useTaxHacker();
  return (
    <>
      <PageTitle title="Three agents, one file">
        Each run returns structured JSON. Hacker proposes, Inspector blocks weak evidence, CFO writes the board note.
        None of them will design evasion.
      </PageTitle>
      <div className="th-grid th-three">
        {data.agents.map((a) => {
          const run = data.lastRuns[a.id];
          return (
            <Link key={a.id} href={thHref(`/agents/${a.id}`)} className="th-card" style={{ display: "block" }}>
              <Badge variant="muted">{a.outputSchema}</Badge>
              <h2 style={{ margin: "12px 0 6px", fontSize: 20, fontWeight: 550 }}>{a.name}</h2>
              <p style={{ margin: 0, color: "var(--th-fog)" }}>{a.role}</p>
              <p style={{ margin: "12px 0 0", fontSize: 13 }}>{a.mandate}</p>
              <p style={{ margin: "10px 0 0", color: "var(--th-fog)", fontSize: 12 }}>{run.headline}</p>
            </Link>
          );
        })}
      </div>
    </>
  );
}

export function AgentStudioView() {
  const params = useParams<{ agent: string }>();
  const agent = params.agent as AgentId;
  const { data, running, runAgent } = useTaxHacker();
  const def = data.agents.find((a) => a.id === agent);
  if (!def) notFound();
  const run = data.lastRuns[def.id];

  return (
    <>
      <PageTitle title={def.name}>{def.mandate}</PageTitle>
      <p style={{ margin: "-8px 0 0", color: "var(--th-fog)", fontSize: 13 }}>{def.refuses}</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {data.agents.map((a) => (
          <Button key={a.id} asChild variant="outline" className={a.id === def.id ? "bg-primary hover:bg-primary" : undefined}>
            <Link href={thHref(`/agents/${a.id}`)} aria-current={a.id === def.id ? "page" : undefined}>
              {a.name}
            </Link>
          </Button>
        ))}
        <Button className="sm:ml-auto" disabled={Boolean(running)} onClick={() => runAgent(def.id)}>
          {running ? "Running…" : data.capabilities.llm ? "Run with LLM" : "Run mock scan"}
        </Button>
      </div>
      <div className="th-grid th-two">
        <section className="th-card">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 550 }}>{run.headline}</h2>
            <Badge variant="muted">{run.mode}</Badge>
          </div>
          <p style={{ color: "var(--th-fog)", fontSize: 12, marginTop: 0 }}>
            {when(run.ranAt)} · {run.durationMs} ms
          </p>
          {run.memo && (
            <pre
              style={{
                whiteSpace: "pre-wrap",
                fontFamily: "var(--th-sans)",
                fontSize: 13.5,
                lineHeight: 1.5,
                margin: "0 0 16px",
              }}
            >
              {run.memo}
            </pre>
          )}
          {run.findings.map((f) => (
            <article key={f.id} style={{ padding: "14px 0", borderTop: "1px solid var(--th-line)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <strong>{f.title}</strong>
                <span className="th-mono">{eur(f.estimatedImpactEur)}</span>
              </div>
              <p style={{ margin: "8px 0", color: "var(--th-fog)" }}>{f.summary}</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <StatusChip status={f.status} />
                <RiskChip risk={f.risk} />
                <Badge variant="muted">{pct(f.confidence)}</Badge>
              </div>
              <p style={{ margin: "10px 0 0", fontSize: 13 }}>
                {f.legalBasis} · Next: {f.nextAction}
              </p>
            </article>
          ))}
        </section>
        <section className="th-card">
          <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 550 }}>Structured JSON</h2>
          <JsonPanel value={run} />
        </section>
      </div>
    </>
  );
}
