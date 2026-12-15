"use client";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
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

      <ToggleGroup
        type="single"
        variant="outline"
        className="flex-wrap"
        value={mode}
        onValueChange={(v) => v && setMode(v as typeof mode)}
        aria-label="Mode"
      >
        {MODES.map((m) => (
          <ToggleGroupItem key={m.id} value={m.id}>
            {m.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <section className="th-card th-constraints">
        <label>
          Complexity
          <Select
            value={constraints.complexity}
            onValueChange={(v) => setConstraints({ ...constraints, complexity: v as Constraints["complexity"] })}
          >
            <SelectTrigger className="mt-1.5 w-full" aria-label="Complexity">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
        </label>
        <label>
          Budget {eur(constraints.budget)}
          <Slider
            className="mt-3"
            min={0}
            max={120000}
            step={5000}
            value={[constraints.budget]}
            onValueChange={([v]) => setConstraints({ ...constraints, budget: v })}
            aria-label="Budget"
          />
        </label>
        <label>
          Geography
          <Select
            value={constraints.mobility}
            onValueChange={(v) => setConstraints({ ...constraints, mobility: v as Constraints["mobility"] })}
          >
            <SelectTrigger className="mt-1.5 w-full" aria-label="Geography">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="france">Stay in France</SelectItem>
              <SelectItem value="eu">A real EU office is acceptable</SelectItem>
            </SelectContent>
          </Select>
        </label>
        <label>
          Cash
          <Select
            value={constraints.distribution}
            onValueChange={(v) => setConstraints({ ...constraints, distribution: v as Constraints["distribution"] })}
          >
            <SelectTrigger className="mt-1.5 w-full" aria-label="Cash">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="retain">Retain in the company</SelectItem>
              <SelectItem value="distribute">Pay the founders</SelectItem>
            </SelectContent>
          </Select>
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
            <Button asChild variant="outline" className="self-start">
              <Link href={thHref(`/scenarios/red-team?scenario=${s.id}`)}>Watch the red team</Link>
            </Button>
          </article>
        ))}
      </div>
    </div>
  );
}
