/** Deterministic tax arithmetic. Rates are inputs. Nothing here is a filing position. */

export function corporateTax(profit: number, rate: number) {
  return Math.round(profit * rate);
}

export function researchCredit(rdPayroll: number, experimentalShare: number, rate: number) {
  return Math.round(rdPayroll * experimentalShare * rate);
}

/** Article 238-style split: nexus fraction at the reduced rate, the rest at the normal rate. */
export function ipElectionTax(input: {
  profit: number;
  ipSlice: number;
  nexus: number;
  corporate: number;
  ipRate: number;
}) {
  const slice = Math.min(Math.max(input.ipSlice, 0), input.profit);
  const rest = input.profit - slice;
  const taxed =
    slice * input.nexus * input.ipRate +
    slice * (1 - input.nexus) * input.corporate +
    rest * input.corporate;
  return Math.round(taxed);
}

/**
 * Same R&D euro cannot fund a full credit and a full nexus numerator without a redo.
 * Stacking is an upper bound, not a combined entitlement.
 */
export function stackedTax(ipTax: number, credit: number) {
  return Math.max(0, ipTax - credit);
}

export function retainedCash(profit: number, tax: number, setup: number) {
  return profit - tax - setup;
}

export function effectiveRate(tax: number, profit: number) {
  if (profit <= 0) return 0;
  return tax / profit;
}
