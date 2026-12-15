// Server-side scenario pricing. Same maths as the front's engine.ts, but fed by DB books + law parameters.
export type Params = Record<string, number>;
export type Books = { profitBeforeTax: number; rdPayroll: number; experimentalShare: number; ipNetIncome: number; nexus: number };

const round = Math.round;

export function baseline(b: Books, p: Params) {
  return round(b.profitBeforeTax * p.corporate_rate);
}
export function cirCredit(b: Books, p: Params) {
  return round(b.rdPayroll * b.experimentalShare * p.cir_rate);
}
function ipSliceTax(b: Books, p: Params) {
  const eligible = b.ipNetIncome * b.nexus * p.ip_rate;
  const residual = b.ipNetIncome * (1 - b.nexus) * p.corporate_rate;
  const rest = (b.profitBeforeTax - b.ipNetIncome) * p.corporate_rate;
  return round(eligible + residual + rest);
}

/** Named tax models stored in scenarios.pricing, so formulas live in data, not in closures. */
export function evalModel(model: string, b: Books, p: Params): number {
  switch (model) {
    case "baseline": return baseline(b, p);
    case "baseline_minus_cir": return baseline(b, p) - cirCredit(b, p);
    case "ip_slice_minus_cir": return ipSliceTax(b, p) - cirCredit(b, p);
    default: throw new Error(`unknown tax model ${model}`);
  }
}

export function priceScenario(s: { pricing: { upper: string; surviving: string }; cost: number; annual_admin: number }, b: Books, p: Params) {
  const base = baseline(b, p);
  const upperTax = evalModel(s.pricing.upper, b, p);
  const survivingTax = evalModel(s.pricing.surviving, b, p);
  const upperSaving = base - upperTax;
  const survivingSaving = base - survivingTax;
  return {
    upperTax, survivingTax, upperSaving, survivingSaving,
    fiveYearSurviving: survivingSaving * 5 - s.cost - s.annual_admin * 4,
    etrUpper: upperTax / b.profitBeforeTax,
    etrSurviving: survivingTax / b.profitBeforeTax,
  };
}
