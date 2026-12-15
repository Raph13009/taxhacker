import "server-only";
import { getSupabaseAdmin, supabaseConfigured } from "@/lib/supabase-server";
import { priceScenario, baseline, cirCredit, type Books, type Params } from "./pricing";
import { getBootstrap } from "@/taxhacker/data/bootstrap";
import type { AgentId, AgentRun, Bootstrap } from "@/taxhacker/data/types";

const DEMO_SIREN = "912458331";
let cachedId: string | null = null;

export async function demoCompanyId(): Promise<string> {
  if (cachedId) return cachedId;
  const { data, error } = await getSupabaseAdmin().from("companies").select("id").eq("siren", DEMO_SIREN).single();
  if (error || !data) throw new Error("demo company not seeded (run pipeline/seed-demo.ts)");
  return (cachedId = data.id as string);
}

const fmtSiren = (s: string) => s.replace(/(\d{3})(?=\d)/g, "$1 ").trim();
const n = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));

/** Full Bootstrap read from Supabase. Throws when the DB is unavailable; callers fall back to the seed. */
export async function loadBootstrap(): Promise<Bootstrap> {
  const db = getSupabaseAdmin();
  const cid = await demoCompanyId();
  const [co, monthly, opps, docs, conns, autos, audit, state, runs] = await Promise.all([
    db.from("companies").select("*").eq("id", cid).single(),
    db.from("monthly_financials").select("*").eq("company_id", cid),
    db.from("opportunities").select("*").eq("company_id", cid),
    db.from("company_documents").select("*").eq("company_id", cid).order("received_at", { ascending: false }),
    db.from("connectors").select("*").eq("company_id", cid),
    db.from("automations").select("*").eq("company_id", cid),
    db.from("audit_events").select("*").eq("company_id", cid).order("at", { ascending: false }).limit(200),
    db.from("company_state").select("key,value").eq("company_id", cid),
    db.from("agent_runs").select("*").eq("company_id", cid).order("created_at", { ascending: false }).limit(30),
  ]);
  for (const r of [co, monthly, opps, docs, conns, autos, audit, state, runs]) if (r.error) throw r.error;

  const base = getBootstrap(); // static parts (agents defs, knowledge samples, flags) + fallback values
  const c = co.data!;
  const st = Object.fromEntries((state.data ?? []).map((x) => [x.key, x.value]));
  const lastRuns = { ...base.lastRuns };
  for (const agent of ["hacker", "inspector", "cfo"] as AgentId[]) {
    const r = runs.data?.find((x) => x.agent === agent);
    if (r) lastRuns[agent] = { id: r.id, agent, ranAt: r.created_at, durationMs: r.duration_ms ?? 0, mode: r.mode, headline: r.headline ?? "", findings: r.findings, memo: r.memo ?? undefined } as AgentRun;
  }

  return {
    ...base,
    company: {
      name: c.name, legalForm: c.legal_form, siren: fmtSiren(c.siren), vat: c.vat, hq: c.hq, sector: c.sector, employees: c.employees,
      fy: c.fy, fyClose: c.fy_close, currency: c.currency, timezone: c.timezone, contact: c.contact, regime: c.regime, jeiUntil: c.jei_until,
    },
    kpis: st.kpis ?? base.kpis,
    monthly: (monthly.data ?? []).map((m) => ({ month: m.month, revenue: n(m.revenue), opex: n(m.opex), payroll: n(m.payroll), vatNet: n(m.vat_net) })),
    opportunities: (opps.data ?? []).map((o) => ({
      id: o.ref, title: o.title, agent: o.agent, impactEur: n(o.impact_eur), cashYear: o.cash_year, confidence: n(o.confidence), risk: o.risk,
      status: o.status, legalBasis: o.legal_basis, summary: o.summary, frontierX: n(o.frontier_x), frontierY: n(o.frontier_y),
    })),
    documents: (docs.data ?? []).map((d) => ({ id: d.ref ?? d.id, name: d.name, kind: d.kind, source: d.source ?? "", receivedAt: d.received_at ?? d.created_at, pages: d.pages ?? 1, status: d.status, notes: d.notes ?? "" })),
    connectors: (conns.data ?? []).map((x) => ({ id: x.ref, name: x.name, category: x.category, status: x.status, lastSync: x.last_sync, description: x.description })),
    automations: (autos.data ?? []).map((a) => ({ id: a.ref, name: a.name, description: a.description, cadence: a.cadence, timezone: a.timezone, nextRun: a.next_run, enabled: a.enabled, lastResult: a.last_result })),
    audit: (audit.data ?? []).map((e) => ({ id: e.id, at: e.at, actor: e.actor, action: e.action, detail: e.detail ?? "", refs: e.refs ?? [] })),
    lastRuns,
    settings: { ...base.settings, ...(st.settings ?? {}), llmEnabled: base.settings.llmEnabled, llmProvider: base.settings.llmProvider, apifyEnabled: base.settings.apifyEnabled },
    capabilities: { ...base.capabilities, persistence: "supabase" },
    generatedAt: new Date().toISOString(),
  } as Bootstrap;
}

/** Everything the Tax Architecture Lab hardcodes in engine.ts / trio.ts, served from the DB. */
export async function loadLabConfig() {
  const db = getSupabaseAdmin();
  const cid = await demoCompanyId();
  const [co, books, params, sources, scens, lib, state] = await Promise.all([
    db.from("companies").select("name,dossier,siren,hq").eq("id", cid).single(),
    db.from("company_books").select("*").eq("company_id", cid).order("fiscal_year", { ascending: false }).limit(1).single(),
    db.from("tax_parameters").select("*"),
    db.from("lab_sources").select("*"),
    db.from("scenarios").select("*").eq("company_id", cid).order("sort"),
    db.from("lab_library").select("*").order("sort"),
    db.from("company_state").select("key,value").eq("company_id", cid),
  ]);
  for (const r of [co, books, params, sources, scens, lib, state]) if (r.error) throw r.error;

  const p: Params = Object.fromEntries(params.data!.map((x) => [x.key, Number(x.value)]));
  const b = books.data!;
  const bk: Books = { profitBeforeTax: n(b.profit_before_tax), rdPayroll: n(b.rd_payroll), experimentalShare: n(b.experimental_share), ipNetIncome: n(b.ip_net_income), nexus: n(b.nexus) };
  const st = Object.fromEntries((state.data ?? []).map((x) => [x.key, x.value]));
  const lib_ = (kind: string) => (lib.data ?? []).filter((x) => x.kind === kind).map((x) => x.payload);

  return {
    source: "supabase" as const,
    company: { id: cid, name: co.data!.name },
    rates: { corporate: p.corporate_rate, ip: p.ip_rate, cir: p.cir_rate, dividend: p.dividend_rate },
    parameters: params.data,
    books: { revenue: n(b.revenue), profitBeforeTax: bk.profitBeforeTax, rdPayroll: bk.rdPayroll, experimentalShare: bk.experimentalShare, ipNetIncome: bk.ipNetIncome, nexus: bk.nexus },
    derived: { currentTax: baseline(bk, p), cirCredit: cirCredit(bk, p) },
    dossier: { name: co.data!.name, siren: fmtSiren(co.data!.siren), hq: co.data!.hq, ...co.data!.dossier, profit: bk.profitBeforeTax, revenue: n(b.revenue) },
    sources: sources.data,
    scenarios: (scens.data ?? []).map((s) => ({
      id: s.id, codename: s.codename, mode: s.mode, modeLabel: s.mode_label, thesis: s.thesis, substance: s.substance, uncertainty: s.uncertainty,
      validated: s.validated, minComplexity: s.min_complexity, minBudget: n(s.min_budget), needsEu: s.needs_eu, cost: n(s.cost), annualAdmin: n(s.annual_admin),
      sourceIds: s.source_ids, graph: s.graph, hacker: s.hacker, inspector: s.inspector, quant: s.quant,
      priced: priceScenario({ pricing: s.pricing, cost: n(s.cost), annual_admin: n(s.annual_admin) }, bk, p),
    })),
    libraries: { lawLevers: lib_("law_lever"), evidenceSignals: lib_("evidence_signal"), referenceCases: lib_("reference_case") },
    weeklyBrief: st.weekly_brief ?? [],
    scanScript: st.scan_script ?? [],
  };
}

// ── Writes (best-effort: never break a user action if persistence fails) ─────
export async function persistAgentRun(run: AgentRun & { grounded?: boolean; sources?: unknown[] }) {
  if (!supabaseConfigured()) return;
  try {
    const db = getSupabaseAdmin();
    const cid = await demoCompanyId();
    await db.from("agent_runs").insert({
      company_id: cid, agent: run.agent, mode: run.mode, headline: run.headline, findings: run.findings, memo: run.memo ?? null,
      duration_ms: run.durationMs, grounded: Boolean(run.grounded), sources: run.sources ?? [],
    });
    await db.from("audit_events").insert({ company_id: cid, actor: run.agent, action: `Completed ${run.mode} run`, detail: run.headline, refs: [run.id] });
  } catch (e) {
    console.error("[persist] agent run failed:", e);
  }
}

export async function persistAudit(ev: { actor: string; action: string; detail?: string; refs?: string[] }) {
  if (!supabaseConfigured()) return;
  try {
    await getSupabaseAdmin().from("audit_events").insert({ company_id: await demoCompanyId(), actor: ev.actor, action: ev.action, detail: ev.detail ?? "", refs: ev.refs ?? [] });
  } catch (e) {
    console.error("[persist] audit failed:", e);
  }
}

export async function persistDocument(d: { id: string; name: string; kind: string; source: string; receivedAt: string; pages: number; status: string; notes: string }) {
  if (!supabaseConfigured()) return;
  try {
    await getSupabaseAdmin().from("company_documents").upsert({
      company_id: await demoCompanyId(), ref: d.id, name: d.name, kind: d.kind, source: d.source, pages: d.pages, status: d.status, notes: d.notes, received_at: d.receivedAt,
    }, { onConflict: "company_id,ref" });
    await persistAudit({ actor: "user", action: "Uploaded a file", detail: d.name, refs: [d.id] });
  } catch (e) {
    console.error("[persist] document failed:", e);
  }
}
