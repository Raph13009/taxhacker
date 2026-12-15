// Loads the demo company (Nordlys SAS) and the lab content into Supabase by importing the front's own modules.
//   npx tsx --env-file=.env.local pipeline/seed-demo.ts
import { createClient } from "@supabase/supabase-js";
import { company, kpis, monthly, opportunities } from "../src/taxhacker/data/company";
import { documents } from "../src/taxhacker/data/documents";
import { auditSeed, connectors, automations, settings } from "../src/taxhacker/data/ops";
import { RATES, books, dossier, sources, scenarios, weeklyBrief, scanScript } from "../src/taxhacker/data/engine";
import { lawLibrary, evidenceLibrary, caseLibrary, BASE_SALARY, BOOKS } from "../src/taxhacker/data/trio";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const must = <T,>(r: { data: T; error: { message: string } | null }, what: string) => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data;
};

// 1. Company
const c = must(
  await db.from("companies").upsert({
    name: company.name, siren: company.siren.replace(/\s/g, ""), legal_form: company.legalForm, vat: company.vat, hq: company.hq,
    sector: company.sector, employees: company.employees, regime: company.regime,
    jei_until: company.jeiUntil, fy: company.fy, fy_close: company.fyClose, currency: company.currency, timezone: company.timezone,
    contact: company.contact, dossier: { objective: dossier.objective, shareholders: dossier.shareholders, people: dossier.people, customers: dossier.customers, ip: dossier.ip },
    is_demo: true,
  }, { onConflict: "siren" }).select("id").single(),
  "company",
);
const cid = c.id as string;

// 2. Books, monthly
must(await db.from("company_books").upsert({
  company_id: cid, fiscal_year: company.fy, revenue: books.revenue, profit_before_tax: books.profitBeforeTax, rd_payroll: books.rdPayroll,
  experimental_share: books.experimentalShare, ip_net_income: books.ipNetIncome, nexus: books.nexus,
}), "books");
must(await db.from("monthly_financials").upsert(monthly.map((m) => ({ company_id: cid, month: m.month, revenue: m.revenue, opex: m.opex, payroll: m.payroll, vat_net: m.vatNet }))), "monthly");

// 3. Opportunities (linked to the knowledge plane)
const schemeFor = (o: { legalBasis: string; title: string }) => {
  const t = `${o.legalBasis} ${o.title}`;
  if (/244 quater B|CIR/i.test(t)) return "cir";
  if (/283|259|reverse|VAT/i.test(t)) return "tva-saas-b2b";
  if (/44 sexies|JEI/i.test(t)) return "jei";
  return null;
};
must(await db.from("opportunities").upsert(opportunities.map((o) => ({
  company_id: cid, ref: o.id, title: o.title, agent: o.agent, impact_eur: o.impactEur, cash_year: o.cashYear, confidence: o.confidence,
  risk: o.risk, status: o.status, legal_basis: o.legalBasis, summary: o.summary, scheme_slug: schemeFor(o), frontier_x: o.frontierX, frontier_y: o.frontierY,
}))), "opportunities");

// 4. Documents, connectors, automations, audit
must(await db.from("company_documents").upsert(documents.map((d) => ({
  company_id: cid, ref: d.id, name: d.name, kind: d.kind, source: d.source, pages: d.pages, status: d.status, notes: d.notes, received_at: d.receivedAt,
})), { onConflict: "company_id,ref" }), "documents");
must(await db.from("connectors").upsert(connectors.map((x) => ({ company_id: cid, ref: x.id, name: x.name, category: x.category, status: x.status, last_sync: x.lastSync, description: x.description }))), "connectors");
must(await db.from("automations").upsert(automations.map((a) => ({ company_id: cid, ref: a.id, name: a.name, description: a.description, cadence: a.cadence, timezone: a.timezone, next_run: a.nextRun, enabled: a.enabled, last_result: a.lastResult }))), "automations");
await db.from("audit_events").delete().eq("company_id", cid);
must(await db.from("audit_events").insert(auditSeed.map((e) => ({ company_id: cid, at: e.at, actor: e.actor, action: e.action, detail: e.detail, refs: e.refs }))), "audit");

// 5. Keyed blobs
must(await db.from("company_state").upsert([
  { company_id: cid, key: "kpis", value: kpis }, { company_id: cid, key: "settings", value: settings },
  { company_id: cid, key: "weekly_brief", value: weeklyBrief }, { company_id: cid, key: "scan_script", value: scanScript },
]), "state");

// 6. Parameters: law vs assumption, each with provenance
const P = (key: string, value: number, unit: string, kind: "law" | "assumption", label: string, legal_ref?: string, source_url?: string) => ({ key, value, unit, kind, label, legal_ref: legal_ref ?? null, source_url: source_url ?? null });
must(await db.from("tax_parameters").upsert([
  P("corporate_rate", RATES.corporate, "ratio", "law", "Normal corporate tax rate", "CGI art. 219", "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542939"),
  P("ip_rate", RATES.ip, "ratio", "law", "Reduced rate on article 238 net income", "CGI art. 219 · art. 238", "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000041468432"),
  P("cir_rate", RATES.cir, "ratio", "law", "CIR headline rate (below the ceiling)", "CGI art. 244 quater B, I"),
  P("dividend_rate", RATES.dividend, "ratio", "law", "Flat tax on dividends", "CGI art. 200 A"),
  P("interest_cap", BOOKS.interestCap, "ratio", "assumption", "Interest deduction cap (front simplifies to share of profit)", "CGI art. 212 bis"),
  P("interest_rate", BOOKS.interestRate, "ratio", "assumption", "Assumed bank loan rate"),
  P("holding_cost", BOOKS.holdingCost, "eur", "assumption", "Setup cost of a French holding"),
  P("employer_charges", 0.45, "ratio", "assumption", "Employer social charges on salary"),
  P("base_salary", BASE_SALARY, "eur", "assumption", "Founder base salary"),
]), "parameters");

// 7. Lab plane
must(await db.from("lab_sources").upsert(sources.map((s) => ({ id: s.id, title: s.title, published: s.published, effective: s.effective, url: s.url, note: s.note,
  scheme_slug: /cir|rd/.test(s.id) ? "cir" : /238/.test(s.id) ? "regime-pi" : /219/.test(s.id) ? "is-taux-reduit-pme" : null }))), "lab_sources");
const PRICING: Record<string, { upper: string; surviving: string }> = {
  ledger: { upper: "baseline_minus_cir", surviving: "baseline_minus_cir" },
  atlas: { upper: "baseline", surviving: "baseline" },
  hydra: { upper: "baseline", surviving: "baseline" },
  phoenix: { upper: "ip_slice_minus_cir", surviving: "baseline_minus_cir" },
};
must(await db.from("scenarios").upsert(scenarios.map((s, i) => ({
  company_id: cid, id: s.id, sort: i, codename: s.codename, mode: s.mode, mode_label: s.modeLabel, thesis: s.thesis, substance: s.substance,
  uncertainty: s.uncertainty, validated: false, min_complexity: s.minComplexity, min_budget: s.minBudget, needs_eu: s.needsEu, cost: s.cost,
  annual_admin: s.annualAdmin, source_ids: s.sourceIds, pricing: PRICING[s.id], graph: s.graph, hacker: s.hacker, inspector: s.inspector, quant: s.quant,
}))), "scenarios");
must(await db.from("lab_library").upsert([
  ...lawLibrary.map((x, i) => ({ kind: "law_lever", id: x.id, sort: i, payload: x })),
  ...evidenceLibrary.map((x, i) => ({ kind: "evidence_signal", id: x.id, sort: i, payload: x })),
  ...caseLibrary.map((x, i) => ({ kind: "reference_case", id: x.id, sort: i, payload: x })),
]), "library");

console.log("seeded company", cid, {
  opportunities: opportunities.length, documents: documents.length, scenarios: scenarios.length, sources: sources.length,
});
