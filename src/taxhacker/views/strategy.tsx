"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  type Constraints,
  type Mode,
  defaultConstraints,
  rank,
} from "@/taxhacker/data/engine";
import { eur, rate } from "@/taxhacker/lib/format";
import { thHref } from "@/taxhacker/lib/base";

const MODES: { id: Mode | "all"; label: string }[] = [
  { id: "all", label: "All modes" },
  { id: "domestic", label: "Domestic" },
  { id: "restructure", label: "Restructuring" },
  { id: "global", label: "Global" },
  { id: "maximum", label: "Maximum legal" },
];

export function StrategyView() {
  const [mode, setMode] = useState<Mode | "all">("all");
  const [constraints, setConstraints] = useState<Constraints>(defaultConstraints);
  const rows = useMemo(
    () => rank(constraints).filter((s) => mode === "all" || s.mode === mode),
    [constraints, mode],
  );

  return (
    <div className="th-term">
      <header className="th-term-head">
        <div>
          <p className="th-kicker">Strategy engine · simulated prices</p>
          <h1>Four ways to redraw Nordlys</h1>
          <p>
          Constraints throw out anything the company will not actually do. Rank is five-year cash after the inspector’s
          cut, not the pretty upper bound.
          {constraints.distribution === "distribute"
            ? " Paying founders does not change corporate tax here. It only changes whose pocket the cash sits in."
            : " Profit stays in the company, so the comparison is corporate tax, not the founders' income tax."}
        </p>
        </div>
      </header>

      <div className="th-modes">
        {MODES.map((m) => (
          <button key={m.id} type="button" data-on={mode === m.id} onClick={() => setMode(m.id)}>
            {m.label}
          </button>
        ))}
      </div>

      <section className="th-card th-constraints">
        <label>
          Complexity
          <select
            className="th-select"
            value={constraints.complexity}
            onChange={(e) => setConstraints({ ...constraints, complexity: e.target.value as Constraints["complexity"] })}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <label>
          Budget {eur(constraints.budget)}
          <input
            type="range"
            min={0}
            max={120000}
            step={5000}
            value={constraints.budget}
            onChange={(e) => setConstraints({ ...constraints, budget: Number(e.target.value) })}
          />
        </label>
        <label>
          Geography
          <select
            className="th-select"
            value={constraints.mobility}
            onChange={(e) => setConstraints({ ...constraints, mobility: e.target.value as Constraints["mobility"] })}
          >
            <option value="france">Stay in France</option>
            <option value="eu">A real EU office is acceptable</option>
          </select>
        </label>
        <label>
          Cash
          <select
            className="th-select"
            value={constraints.distribution}
            onChange={(e) =>
              setConstraints({ ...constraints, distribution: e.target.value as Constraints["distribution"] })
            }
          >
            <option value="retain">Retain in the company</option>
            <option value="distribute">Pay the founders</option>
          </select>
        </label>
      </section>

      <div className="th-grid">
        {rows.map((s) => (
          <article key={s.id} className="th-card" data-shut={!s.open}>
            <div className="th-card-h">
              <h2>{s.codename}</h2>
              <span>{s.open ? s.modeLabel : "Outside constraints"}</span>
            </div>
            <p>{s.thesis}</p>
            <dl className="th-dl">
              <div>
                <dt>Upper-bound rate</dt>
                <dd>{rate(s.etrUpper)}</dd>
              </div>
              <div>
                <dt>Rate that survives</dt>
                <dd>{rate(s.etrSurviving)}</dd>
              </div>
              <div>
                <dt>5-year cash, surviving</dt>
                <dd>{eur(s.fiveYearSurviving)}</dd>
              </div>
              <div>
                <dt>Setup</dt>
                <dd>{eur(s.cost)}</dd>
              </div>
            </dl>
            <p className="th-aside">{s.substance}</p>
            <p className="th-aside">Not validated. A lawyer still has to sign the position.</p>
            <Link className="th-btn" href={thHref(`/redteam?scenario=${s.id}`)}>
              Watch the red team
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
