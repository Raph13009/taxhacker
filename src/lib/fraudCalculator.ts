import { CORPORATE_TAX_BASE, FRAUD_BRICKS, type BrickGroup, type FraudBrick } from "@/data/fraudBricks";

export type BrickScore = {
  id: string;
  title: string;
  group: BrickGroup;
  riskLevel: FraudBrick["riskLevel"];
  gainMin: number;
  gainMax: number;
  gainMid: number;
  gainPctCorporateTax: number;
  legalBasis: string;
  sanction: string;
  condition: string;
  detectionProbability: number;
  expectedSanction: number;
  adjustedGain: number;
};

export type GroupTotals = {
  gainMin: number;
  gainMax: number;
  adjustedGain: number;
  gainPctCorporateTax: number;
};

export type ComparisonTotals = Record<BrickGroup, GroupTotals>;

const EMPTY: GroupTotals = { gainMin: 0, gainMax: 0, adjustedGain: 0, gainPctCorporateTax: 0 };

export function scoreBrick(brick: FraudBrick, corporateTax = CORPORATE_TAX_BASE): BrickScore {
  const gainMid = (brick.gainMin + brick.gainMax) / 2;
  const expectedSanction = brick.sanctionRate * gainMid;
  const adjustedGain = gainMid * (1 - brick.detectionProbability) - expectedSanction;
  return {
    id: brick.id,
    title: brick.title,
    group: brick.group,
    riskLevel: brick.riskLevel,
    gainMin: brick.gainMin,
    gainMax: brick.gainMax,
    gainMid,
    gainPctCorporateTax: corporateTax === 0 ? 0 : (gainMid / corporateTax) * 100,
    legalBasis: brick.legalBasis,
    sanction: brick.sanction,
    condition: brick.condition,
    detectionProbability: brick.detectionProbability,
    expectedSanction,
    adjustedGain,
  };
}

export function computeBrickTotals(activeIds: string[], corporateTax = CORPORATE_TAX_BASE) {
  const wanted = new Set(activeIds);
  const results = FRAUD_BRICKS.filter((brick) => wanted.has(brick.id)).map((brick) => scoreBrick(brick, corporateTax));
  const totals: ComparisonTotals = {
    lawful: { ...EMPTY },
    borderline: { ...EMPTY },
    investigation: { ...EMPTY },
  };
  for (const row of results) {
    const bucket = totals[row.group];
    bucket.gainMin += row.gainMin;
    bucket.gainMax += row.gainMax;
    bucket.adjustedGain += row.adjustedGain;
  }
  for (const group of Object.keys(totals) as BrickGroup[]) {
    const mid = (totals[group].gainMin + totals[group].gainMax) / 2;
    totals[group].gainPctCorporateTax = corporateTax === 0 ? 0 : (mid / corporateTax) * 100;
  }
  return { results, totals };
}

export type FlowRow = { source: string; target: string; value: number };

/** Lawful savings move from corporate tax into cash. Borderline savings move into a risk provision. Investigation adds a separate latent debt and does not increase cash. */
export function applyComparisonFlows(links: FlowRow[], activeIds: string[]): FlowRow[] {
  const { results } = computeBrickTotals(activeIds);
  const lawful = results.filter((row) => row.group === "lawful").reduce((sum, row) => sum + row.gainMid, 0);
  const borderline = results.filter((row) => row.group === "borderline").reduce((sum, row) => sum + row.gainMid, 0);
  const investigation = results.filter((row) => row.group === "investigation").reduce((sum, row) => sum + row.gainMid, 0);
  const taxLink = links.find((link) => link.target === "Corporate tax");
  const taxCut = Math.min(taxLink?.value ?? 0, lawful + borderline);
  const cashGain = Math.min(lawful, taxCut);
  const riskProvision = taxCut - cashGain;

  const next = links.flatMap((link) => {
    if (link.target === "Corporate tax") {
      const value = link.value - taxCut;
      return value > 0 ? [{ ...link, value }] : [];
    }
    if (link.target === "Cash") return [{ ...link, value: link.value + cashGain }];
    return [link];
  });
  if (riskProvision > 0) next.push({ source: "Revenue", target: "Risk provision", value: riskProvision });
  if (investigation > 0) next.push({ source: "Latent debt", target: "Latent tax debt", value: investigation });
  return next;
}
