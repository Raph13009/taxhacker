import assert from "node:assert/strict";
import test from "node:test";
import { FRAUD_BRICKS } from "../data/fraudBricks.ts";
import { applyComparisonFlows, computeBrickTotals, scoreBrick } from "./fraudCalculator.ts";

test("adjusted gain keeps the midpoint, the detection chance and the sanction", () => {
  const merger = FRAUD_BRICKS.find((brick) => brick.id === "merger");
  assert.ok(merger);
  const score = scoreBrick(merger);
  assert.equal(score.gainMid, 140_000);
  assert.equal(score.expectedSanction, 56_000);
  assert.equal(score.adjustedGain, 14_000);
  assert.equal(Math.round(score.gainPctCorporateTax * 10) / 10, 32.9);
});

test("an investigation gain is a latent debt, not cash left over", () => {
  const vat = FRAUD_BRICKS.find((brick) => brick.id === "vat-carousel");
  assert.ok(vat);
  const score = scoreBrick(vat);
  assert.equal(score.gainMid, 250_000);
  assert.equal(score.adjustedGain, -200_000);
  assert.ok(score.adjustedGain < 0);
});

test("totals add only the active actions", () => {
  const { totals, results } = computeBrickTotals(["parent-subsidiary", "innovation-credit", "vat-carousel"]);
  assert.equal(results.length, 3);
  assert.equal(totals.lawful.gainMin, 80_000);
  assert.equal(totals.lawful.gainMax, 210_000);
  assert.equal(totals.borderline.gainMin, 0);
  assert.equal(totals.investigation.adjustedGain, -200_000);
  const parent = scoreBrick(FRAUD_BRICKS.find((brick) => brick.id === "parent-subsidiary")!);
  const credit = scoreBrick(FRAUD_BRICKS.find((brick) => brick.id === "innovation-credit")!);
  assert.equal(totals.lawful.adjustedGain, parent.adjustedGain + credit.adjustedGain);
});

test("lawful and borderline flows stay inside revenue, investigation does not become cash", () => {
  const links = [
    { source: "Revenue", target: "Corporate tax", value: 425_000 },
    { source: "Revenue", target: "Cash", value: 1_275_000 },
  ];
  const before = links.reduce((sum, link) => sum + link.value, 0);
  const after = applyComparisonFlows(links, ["parent-subsidiary", "merger", "hidden-revenue"]);
  const fromRevenue = after.filter((link) => link.source === "Revenue").reduce((sum, link) => sum + link.value, 0);
  assert.equal(fromRevenue, before);
  assert.equal(after.find((link) => link.target === "Cash")?.value, 1_275_000 + 85_000);
  assert.equal(after.find((link) => link.target === "Risk provision")?.value, 140_000);
  assert.equal(after.find((link) => link.target === "Latent tax debt")?.value, 200_000);
  assert.equal(after.some((link) => link.source === "Revenue" && link.target === "Latent tax debt"), false);
});
