"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useState } from "react";
import { StructureGraph } from "@/taxhacker/components/structure-graph";
import { currentTax, price, scenarios } from "@/taxhacker/data/engine";
import { eur, rate } from "@/taxhacker/lib/format";

export function StructureView() {
  const [id, setId] = useState(scenarios[3].id);
  const scenario = price(scenarios.find((s) => s.id === id) ?? scenarios[0]);
  const before = currentTax;
  const after = scenario.upperTax;

  return (
    <div className="th-term">
      <header className="th-term-head">
        <div>
          <p className="th-kicker">Structure simulator · drawings, not entities that exist</p>
          <h1>{scenario.codename}</h1>
          <p>{scenario.thesis}</p>
        </div>
      </header>
      <ToggleGroup
        type="single"
        variant="outline"
        className="flex-wrap"
        value={id}
        onValueChange={(v) => v && setId(v as typeof id)}
        aria-label="Scenario"
      >
        {scenarios.map((s) => (
          <ToggleGroupItem key={s.id} value={s.id}>
            {s.codename.replace("Project ", "")}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="th-split">
        <section className="th-card th-graph-card">
          <StructureGraph nodes={scenario.graph.nodes} edges={scenario.graph.edges} />
        </section>
        <section className="th-card">
          <h2>Before → modeled after</h2>
          <div className="th-bars" aria-hidden="true">
            <div>
              <span>Now</span>
              <i style={{ width: "100%" }} />
              <b>{eur(before)}</b>
            </div>
            <div>
              <span>Upper bound</span>
              <i style={{ width: `${Math.max(8, (after / before) * 100)}%` }} data-hot="true" />
              <b>{eur(after)}</b>
            </div>
          </div>
          <dl className="th-dl">
            <div>
              <dt>Upper-bound rate</dt>
              <dd>{rate(scenario.etrUpper)}</dd>
            </div>
            <div>
              <dt>Surviving rate</dt>
              <dd>{rate(scenario.etrSurviving)}</dd>
            </div>
            <div>
              <dt>Setup cost</dt>
              <dd>{eur(scenario.cost)}</dd>
            </div>
            <div>
              <dt>Uncertainty</dt>
              <dd>{scenario.uncertainty}</dd>
            </div>
          </dl>
          <p>{scenario.substance}</p>
          <p className="th-aside">{scenario.quant}</p>
          <p className="th-aside">Hypothetical. Not a verified saving. Not legally validated.</p>
        </section>
      </div>
    </div>
  );
}
