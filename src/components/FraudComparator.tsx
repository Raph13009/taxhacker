"use client";

import { FRAUD_BRICKS, type BrickGroup, type RiskLevel } from "@/data/fraudBricks";
import { computeBrickTotals, type BrickScore, type GroupTotals } from "@/lib/fraudCalculator";
import { eur } from "@/taxhacker/lib/format";

const GROUPS: { id: BrickGroup; title: string; banner?: string }[] = [
  { id: "lawful", title: "Lawful" },
  { id: "borderline", title: "Borderline" },
  { id: "investigation", title: "Investigation", banner: "Fictional gain / latent debt" },
];

const RISK: Record<RiskLevel, string> = {
  low: "Low risk",
  high: "High risk",
  very_high: "Very high risk",
};

export function FraudComparator({ activeIds, onToggle }: { activeIds: string[]; onToggle: (id: string) => void }) {
  const { totals } = computeBrickTotals(activeIds);
  const on = new Set(activeIds);

  return (
    <section className="th-compare" aria-label="Tax comparison">
      {GROUPS.map((group) => (
        <div key={group.id} className="th-compare-col" data-group={group.id}>
          <header>
            <h2>{group.title}</h2>
            {group.banner && <p className="th-compare-banner">{group.banner}</p>}
          </header>
          <div className="th-compare-list">
            {FRAUD_BRICKS.filter((brick) => brick.group === group.id).map((brick) => {
              const active = on.has(brick.id);
              const score = computeBrickTotals([brick.id]).results[0];
              return (
                <article key={brick.id} className="th-compare-card" data-on={active}>
                  <div className="th-compare-top">
                    <h3>{brick.title}</h3>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={active}
                      aria-label={`${brick.title}, ${active ? "on" : "off"}`}
                      data-on={active}
                      onClick={() => onToggle(brick.id)}
                    >
                      <i />
                    </button>
                  </div>
                  <span className="th-compare-risk" data-risk={brick.riskLevel}>
                    {RISK[brick.riskLevel]}
                  </span>
                  <Amount score={score} />
                  <p>
                    <b>Basis.</b> {score.legalBasis}
                  </p>
                  <p>
                    <b>Condition.</b> {score.condition}
                  </p>
                  <p>
                    <b>Sanction.</b> {score.sanction}
                  </p>
                </article>
              );
            })}
          </div>
          <ColumnTotal group={group.id} totals={totals[group.id]} />
        </div>
      ))}
      <div className="th-compare-split" aria-hidden="true" />
    </section>
  );
}

function Amount({ score }: { score: BrickScore }) {
  const negative = score.adjustedGain < 0;
  if (score.group === "investigation") {
    return (
      <div className="th-compare-money">
        <p>Fictional range {eur(score.gainMin)} to {eur(score.gainMax)}. Not available cash.</p>
        <p>
          Adjusted position{" "}
          <strong data-negative={negative} data-strike={negative}>
            {eur(score.adjustedGain)}
          </strong>
          <span> · {score.gainPctCorporateTax.toFixed(1)}% of corporate tax</span>
        </p>
      </div>
    );
  }
  return (
    <div className="th-compare-money">
      <p>
        {eur(score.gainMin)} to {eur(score.gainMax)}
      </p>
      <p>
        Adjusted gain <strong>{eur(score.adjustedGain)}</strong>
        <span> · {score.gainPctCorporateTax.toFixed(1)}% of corporate tax</span>
      </p>
    </div>
  );
}

function ColumnTotal({ group, totals }: { group: BrickGroup; totals: GroupTotals }) {
  const negative = totals.adjustedGain < 0;
  return (
    <footer className="th-compare-total">
      <p>
        {group === "investigation" ? "Fictional range" : "Gain"} {eur(totals.gainMin)} to {eur(totals.gainMax)}
      </p>
      <p>
        Adjusted <strong data-negative={negative} data-strike={negative}>{eur(totals.adjustedGain)}</strong>
        <span> · {totals.gainPctCorporateTax.toFixed(1)}% of corporate tax</span>
      </p>
    </footer>
  );
}
