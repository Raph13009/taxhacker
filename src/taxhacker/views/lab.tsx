"use client";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useMemo, useState } from "react";
import { FlowSankey } from "@/taxhacker/components/flow-sankey";
import {
  baseline,
  bricks,
  defaultSim,
  findingTotals,
  ANDORRA_LIFE,
  findings,
  flowOf,
  fraudsterPocket,
  simulate,
  type BrickId,
  type BrickTone,
  type SimState,
  type Statement,
} from "@/taxhacker/data/bricks";
import { FraudComparator } from "@/components/FraudComparator";
import { applyComparisonFlows } from "@/lib/fraudCalculator";
import { eur } from "@/taxhacker/lib/format";

const lanes: { tone: BrickTone; title: string }[] = [
  { tone: "good", title: "Lawful" },
  { tone: "warn", title: "Borderline" },
  { tone: "bad", title: "Investigation" },
];

export function LabView() {
  const [sim, setSim] = useState<SimState>(defaultSim);
  const [compare, setCompare] = useState<string[]>([]);
  const [selected, setSelected] = useState<BrickId>("cii");
  const now = useMemo(() => simulate(sim), [sim]);
  const file = useMemo(() => findings(sim), [sim]);
  const crime = useMemo(() => findingTotals(file), [file]);
  const pocket = useMemo(() => fraudsterPocket(file), [file]);
  const links = useMemo(() => applyComparisonFlows(flowOf(now, pocket), compare), [now, pocket, compare]);
  const on = (id: BrickId) => sim.active.includes(id);

  function toggle(id: BrickId) {
    setSelected(id);
    setSim((current) => ({
      ...current,
      active: current.active.includes(id) ? current.active.filter((item) => item !== id) : [...current.active, id],
    }));
  }

  function patch(partial: Partial<SimState>) {
    setSim((current) => ({ ...current, ...partial }));
  }

  const withSelected = useMemo(
    () => simulate({ ...sim, active: sim.active.includes(selected) ? sim.active : [...sim.active, selected] }),
    [sim, selected],
  );

  return (
    <div className="th-term th-lab">
      <div className="th-faces">
        <Face
          kicker="Company"
          a="Net profit"
          a0={baseline.netProfit}
          a1={now.netProfit}
          b="Cash"
          b0={baseline.companyCash}
          b1={now.companyCash}
        />
        <Face
          kicker={pocket > 0 ? "Camille · fictional" : "Camille"}
          a="After-tax income"
          a0={baseline.founderIncome}
          a1={now.founderIncome + pocket}
          b="Wealth"
          b0={baseline.founderWealth}
          b1={now.founderWealth + pocket}
          note={pocket > 0 ? "fictional" : undefined}
        />
        <Face
          kicker="Government"
          a="Tax, VAT and contributions"
          a0={baseline.government}
          a1={now.government}
          b="Of which corporate tax"
          b0={baseline.corporateTax}
          b1={now.corporateTax + now.holdingTax + now.mergerNow}
        />
      </div>

      <div className="th-board">
        <div className="th-library">
          {lanes.map((lane) => (
            <section key={lane.tone}>
              <h2 data-tone={lane.tone}>{lane.title}</h2>
              {bricks.filter((item) => item.tone === lane.tone).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-tone={item.tone}
                  data-on={on(item.id)}
                  data-pick={selected === item.id}
                  onClick={() => setSelected(item.id)}
                >
                  <span>{item.title}</span>
                  <i
                    role="switch"
                    aria-checked={on(item.id)}
                    aria-label={item.title}
                    onClick={(event) => {
                      event.stopPropagation();
                      toggle(item.id);
                    }}
                  />
                </button>
              ))}
            </section>
          ))}
        </div>

        <div className="th-stage-main">
          <FlowSankey links={links} height={300} />
          {file.length > 0 && (
            <div className="th-case">
              <p>File · outside declared profit</p>
              <ul>
                <li><span>Apparent enrichment</span><strong>{eur(crime.apparent)}</strong></li>
                <li><span>Undeclared income</span><strong>{eur(crime.undeclared)}</strong></li>
                <li><span>Unpaid tax and contributions</span><strong>{eur(crime.unpaid)}</strong></li>
                <li><span>Diverted funds</span><strong>{eur(crime.diverted)}</strong></li>
                <li><span>Assessed loss</span><strong>{eur(crime.prejudice)}</strong></li>
              </ul>
            </div>
          )}
        </div>

        <ModuleCard id={selected} sim={sim} now={now} on={withSelected} patch={patch} />
      </div>

      <FraudComparator
        activeIds={compare}
        onToggle={(id) => setCompare((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))}
      />

      <table className="th-score">
        <thead>
          <tr>
            <th>Before / after</th>
            <th>Start</th>
            <th>Now</th>
            <th>Change</th>
          </tr>
        </thead>
        <tbody>
          <Row label="Revenue" before={baseline.revenue} after={now.revenue} />
          <Row label="Operating expenses" before={baseline.opex} after={now.opex} better="down" />
          <Row label="Salaries" before={baseline.salary} after={now.salary} />
          <Row label="Social contributions" before={baseline.social} after={now.social} />
          <Row label="Financing cost" before={baseline.interest} after={now.interest} better="down" />
          <Row label="Taxable profit" before={baseline.taxable} after={now.taxable} />
          <Row label="Corporate tax" before={baseline.corporateTax} after={now.corporateTax} better="down" />
          <Row label="Personal tax" before={baseline.personalTax} after={now.personalTax} better="down" />
          <Row label="VAT remitted" before={baseline.vat} after={now.vat} />
          <Row label="Company cash" before={baseline.companyCash} after={now.companyCash} />
          <Row label={pocket > 0 ? "Camille's income, including fictional" : "Camille's income"} before={baseline.founderIncome} after={now.founderIncome + pocket} />
          <Row label={pocket > 0 ? "Camille's wealth, including fictional" : "Camille's wealth"} before={baseline.founderWealth} after={now.founderWealth + pocket} />
        </tbody>
      </table>
    </div>
  );
}

function Face({
  kicker,
  a,
  a0,
  a1,
  b,
  b0,
  b1,
  invert = false,
  note,
}: {
  kicker: string;
  a: string;
  a0: number;
  a1: number;
  b: string;
  b0: number;
  b1: number;
  invert?: boolean;
  note?: string;
}) {
  return (
    <article className="th-face" data-file={note ? "true" : undefined}>
      <p>{kicker}</p>
      <div>
        <span>{a}</span>
        <strong>{eur(a1)}</strong>
        <em data-move={move(a1 - a0, invert)}>{gap(a1 - a0)}{note && a1 !== a0 ? ` ${note}` : ""}</em>
      </div>
      <div>
        <span>{b}</span>
        <strong>{eur(b1)}</strong>
        <em data-move={move(b1 - b0, invert)}>{gap(b1 - b0)}{note && b1 !== b0 ? ` ${note}` : ""}</em>
      </div>
    </article>
  );
}

function Row({ label, before, after, better = "up" }: { label: string; before: number; after: number; better?: "up" | "down" }) {
  const delta = after - before;
  const good = delta !== 0 && (better === "up" ? delta > 0 : delta < 0);
  return (
    <tr>
      <th>{label}</th>
      <td>{eur(before)}</td>
      <td>{eur(after)}</td>
      <td data-move={delta === 0 ? "flat" : good ? "up" : "down"}>{gap(delta)}</td>
    </tr>
  );
}

function gap(delta: number) {
  if (delta === 0) return "—";
  return `${delta > 0 ? "+" : ""}${eur(delta)}`;
}

function move(delta: number, invert = false) {
  if (delta === 0) return "flat";
  const up = invert ? delta < 0 : delta > 0;
  return up ? "up" : "down";
}

function ModuleCard({
  id,
  sim,
  now,
  on,
  patch,
}: {
  id: BrickId;
  sim: SimState;
  now: Statement;
  on: Statement;
  patch: (partial: Partial<SimState>) => void;
}) {
  const active = sim.active.includes(id);
  return (
    <aside className="th-module" data-tone={bricks.find((item) => item.id === id)?.tone}>
      <p>{active ? "On" : "Off"}</p>
      <h2>{bricks.find((item) => item.id === id)?.title}</h2>
      <p>{story(id, sim, on)}</p>
      {id === "parent" && active && (
        <label>
          Dividends paid {eur(sim.dividends)}
          <Slider className="my-2" min={0} max={800000} step={50000} value={[sim.dividends]} onValueChange={([v]) => patch({ dividends: v })} aria-label="Dividends paid" />
        </label>
      )}
      {id === "cii" && active && (
        <label>
          Spend {eur(sim.ciiSpend)} · credit {eur(now.cii)}
          <Slider className="my-2" min={0} max={600000} step={20000} value={[sim.ciiSpend]} onValueChange={([v]) => patch({ ciiSpend: v })} aria-label="Innovation spend" />
        </label>
      )}
      {id === "depreciation" && active && (
        <label>
          Purchase {eur(sim.assetCost)} · {sim.assetYears} years · charge {eur(now.depreciation)}
          <Slider className="my-2" min={50000} max={500000} step={10000} value={[sim.assetCost]} onValueChange={([v]) => patch({ assetCost: v })} aria-label="Asset purchase price" />
        </label>
      )}
      {id === "merger" && active && (
        <label>
          Tax due now {eur(now.mergerNow)} · deferred {eur(now.mergerLater)}
          <Button variant="outline" size="sm" className="self-start" onClick={() => patch({ mergerDefer: !sim.mergerDefer })}>
            {sim.mergerDefer ? "Deferred" : "Due now"}
          </Button>
        </label>
      )}
      {id === "apport" && active && (
        <label>
          Sale proceeds {eur(now.apportCash)} · tax {eur(now.apportTaxDue + now.apportDeferred)}
          <Button variant="outline" size="sm" className="self-start" onClick={() => patch({ apportEligible: !sim.apportEligible })}>
            {sim.apportEligible ? "Deferred" : "Due now"}
          </Button>
        </label>
      )}
      {id === "lbo" && active && (
        <label>
          Interest {eur(now.interest)} · of which {eur(now.denied)} non-deductible · debt left {eur(now.debtLeft)}
          <Slider className="my-2" min={0} max={4000000} step={100000} value={[sim.lboPrincipal]} onValueChange={([v]) => patch({ lboPrincipal: v })} aria-label="Amount borrowed" />
        </label>
      )}
      {id === "treaty" && active && (
        <label>
          {sim.treatyCountry} · credit {eur(now.treatyCredit)} · foreign tax {eur(now.foreignTax)}
          <Select value={sim.treatyCountry} onValueChange={(v) => patch({ treatyCountry: v })}>
            <SelectTrigger className="my-2 w-full" aria-label="Treaty country">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["Germany", "Netherlands", "Spain", "United States"].map((country) => (
                <SelectItem key={country} value={country}>
                  {country}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      )}
      {id === "andorra" && (
        <label>
          <Button variant="outline" size="sm" className="self-start" onClick={() => patch({ andorraOffence: !sim.andorraOffence })}>
            {sim.andorraOffence ? "Offence in the file" : "No offence on file"}
          </Button>
        </label>
      )}
    </aside>
  );
}

function story(id: BrickId, sim: SimState, now: Statement) {
  if (id === "parent") return `A dividend paid to a parent company. Tax is ${eur(now.holdingTax)}: 5% of the dividend taxed at 25%, instead of 30% if Camille received it personally.`;
  if (id === "cii") return `A tax credit on prototype spending. It cuts corporate tax by ${eur(now.cii)}. Revenue does not change.`;
  if (id === "depreciation") return `The price of equipment is spread over ${sim.assetYears} years. Each year, ${eur(now.depreciation)} reduces profit, and therefore tax.`;
  if (id === "merger") return `Two companies become one. Tax on the gain is ${eur(now.mergerNow + now.mergerLater)}${sim.mergerDefer ? ", deferred" : ", paid now"}. Deferral does not cancel it.`;
  if (id === "apport") return `Camille swaps her shares for ${eur(now.apportCash)} in cash. Tax on the gain is ${sim.apportEligible ? `deferred: ${eur(now.apportDeferred)}` : `paid now: ${eur(now.apportTaxDue)}`}.`;
  if (id === "lbo") return `A company bought with borrowed money. The bank receives ${eur(now.interest)} of interest. Only part of that reduces tax.`;
  if (id === "treaty") return `The same income is taxed in France and in ${sim.treatyCountry}. France deducts the tax already paid there, ${eur(now.treatyCredit)}, so it is not taxed twice.`;
  if (id === "vat") return "VAT charged to customers and not paid to the state. In the file, €350,000 stays with Camille.";
  if (id === "hidden") return "Receipts missing from declared revenue. In the file, €600,000 reaches Camille, and €150,000 of tax is missing.";
  if (id === "residency") return "Income declared in a country where the person does not live. The file records €220,000 of unpaid tax.";
  if (id === "workforce") return "Work paid with no payroll filing. The file shows €420,000 leaving the accounts and €90,000 of missing contributions.";
  if (id === "abuse") return "The company pays the founder's personal expenses. The file records €310,000.";
  if (id === "creditfraud") return "A tax credit claimed without the spending that would justify it. The file records €180,000.";
  if (id === "andorra") return `Camille runs her living costs through the holding. In the file, ${eur(ANDORRA_LIFE)} of personal expenses are paid by the company and land with her.`;
  return "";
}
