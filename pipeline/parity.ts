// Checks that /api/lab/config returns exactly what the front hardcodes (engine.ts / trio.ts).
//   npx tsx pipeline/parity.ts http://localhost:3111
import { RATES, books, sources, scenarios, price, currentTax, cirCreditValue, weeklyBrief, scanScript } from "../src/taxhacker/data/engine";
import { lawLibrary, evidenceLibrary, caseLibrary } from "../src/taxhacker/data/trio";

const base = process.argv[2] ?? "http://localhost:3111";
const api = await (await fetch(`${base}/api/lab/config`)).json();
let fails = 0;
// JSONB does not preserve key order, so compare with sorted keys.
const canon = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x));
const eq = (name: string, a: unknown, b: unknown) => {
  const ok = canon(a) === canon(b);
  console.log(ok ? "  ok  " : " FAIL ", name);
  if (!ok) { fails++; console.log("   api:", JSON.stringify(a).slice(0, 160), "\n   front:", JSON.stringify(b).slice(0, 160)); }
};
console.log("source:", api.source);
eq("rates", api.rates, RATES);
eq("books (revenue/profit/rd/share/ip/nexus)", api.books, { revenue: books.revenue, profitBeforeTax: books.profitBeforeTax, rdPayroll: books.rdPayroll, experimentalShare: books.experimentalShare, ipNetIncome: books.ipNetIncome, nexus: books.nexus });
eq("currentTax", api.derived.currentTax, currentTax);
eq("cirCredit", api.derived.cirCredit, cirCreditValue());
eq("sources", api.sources.map((s: any) => [s.id, s.title, s.published, s.effective, s.url, s.note]).sort(), sources.map((s) => [s.id, s.title, s.published, s.effective, s.url, s.note]).sort());
for (const s of scenarios) {
  const a = api.scenarios.find((x: any) => x.id === s.id);
  const f = price(s);
  eq(`scenario ${s.id} pricing`, a?.priced, { upperTax: f.upperTax, survivingTax: f.survivingTax, upperSaving: f.upperSaving, survivingSaving: f.survivingSaving, fiveYearSurviving: f.fiveYearSurviving, etrUpper: f.etrUpper, etrSurviving: f.etrSurviving });
  eq(`scenario ${s.id} content`, [a?.codename, a?.thesis, a?.substance, a?.hacker, a?.inspector, a?.quant, a?.sourceIds, a?.graph, a?.minBudget, a?.cost, a?.annualAdmin], [s.codename, s.thesis, s.substance, s.hacker, s.inspector, s.quant, s.sourceIds, s.graph, s.minBudget, s.cost, s.annualAdmin]);
}
eq("law levers", api.libraries.lawLevers, lawLibrary);
eq("evidence signals", api.libraries.evidenceSignals, evidenceLibrary);
eq("reference cases", api.libraries.referenceCases, caseLibrary);
eq("weekly brief", api.weeklyBrief, weeklyBrief);
eq("scan script", api.scanScript, scanScript);
console.log(fails ? `\n${fails} MISMATCH(ES)` : "\nAll parity checks passed");
process.exit(fails ? 1 : 0);
