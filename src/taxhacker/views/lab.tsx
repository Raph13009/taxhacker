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
import { eur } from "@/taxhacker/lib/format";

const lanes: { tone: BrickTone; title: string }[] = [
  { tone: "good", title: "Légal" },
  { tone: "warn", title: "Frontière" },
  { tone: "bad", title: "Enquête" },
];

export function LabView() {
  const [sim, setSim] = useState<SimState>(defaultSim);
  const [selected, setSelected] = useState<BrickId>("cii");
  const now = useMemo(() => simulate(sim), [sim]);
  const file = useMemo(() => findings(sim), [sim]);
  const crime = useMemo(() => findingTotals(file), [file]);
  const pocket = useMemo(() => fraudsterPocket(file), [file]);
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
          kicker="Société"
          a="Résultat net"
          a0={baseline.netProfit}
          a1={now.netProfit}
          b="Trésorerie"
          b0={baseline.companyCash}
          b1={now.companyCash}
        />
        <Face
          kicker={pocket > 0 ? "Camille · fictif" : "Camille"}
          a="Revenu après impôt"
          a0={baseline.founderIncome}
          a1={now.founderIncome + pocket}
          b="Patrimoine"
          b0={baseline.founderWealth}
          b1={now.founderWealth + pocket}
          note={pocket > 0 ? "fictif" : undefined}
        />
        <Face
          kicker="État"
          a="Impôts, TVA et cotisations"
          a0={baseline.government}
          a1={now.government}
          b="Dont impôt société"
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
          <FlowSankey links={flowOf(now, pocket)} height={300} />
          {file.length > 0 && (
            <div className="th-case">
              <p>Dossier · hors du résultat déclaré</p>
              <ul>
                <li><span>Enrichissement apparent</span><strong>{eur(crime.apparent)}</strong></li>
                <li><span>Revenus non déclarés</span><strong>{eur(crime.undeclared)}</strong></li>
                <li><span>Impôts et cotisations non payés</span><strong>{eur(crime.unpaid)}</strong></li>
                <li><span>Fonds détournés</span><strong>{eur(crime.diverted)}</strong></li>
                <li><span>Préjudice retenu</span><strong>{eur(crime.prejudice)}</strong></li>
              </ul>
            </div>
          )}
        </div>

        <ModuleCard id={selected} sim={sim} now={now} on={withSelected} patch={patch} />
      </div>

      <table className="th-score">
        <thead>
          <tr>
            <th>Avant / après</th>
            <th>Départ</th>
            <th>Maintenant</th>
            <th>Écart</th>
          </tr>
        </thead>
        <tbody>
          <Row label="Chiffre d'affaires" before={baseline.revenue} after={now.revenue} />
          <Row label="Charges d'exploitation" before={baseline.opex} after={now.opex} better="down" />
          <Row label="Salaires" before={baseline.salary} after={now.salary} />
          <Row label="Cotisations" before={baseline.social} after={now.social} />
          <Row label="Coût du financement" before={baseline.interest} after={now.interest} better="down" />
          <Row label="Résultat imposable" before={baseline.taxable} after={now.taxable} />
          <Row label="Impôt société" before={baseline.corporateTax} after={now.corporateTax} better="down" />
          <Row label="Impôt personnel" before={baseline.personalTax} after={now.personalTax} better="down" />
          <Row label="TVA reversée" before={baseline.vat} after={now.vat} />
          <Row label="Cash société" before={baseline.companyCash} after={now.companyCash} />
          <Row label={pocket > 0 ? "Revenu de Camille, dont fictif" : "Revenu de Camille"} before={baseline.founderIncome} after={now.founderIncome + pocket} />
          <Row label={pocket > 0 ? "Patrimoine de Camille, dont fictif" : "Patrimoine de Camille"} before={baseline.founderWealth} after={now.founderWealth + pocket} />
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
      <p>{active ? "Activée" : "Éteinte"}</p>
      <h2>{bricks.find((item) => item.id === id)?.title}</h2>
      <p>{story(id, sim, on)}</p>
      {id === "parent" && active && (
        <label>
          Dividendes versés {eur(sim.dividends)}
          <Slider className="my-2" min={0} max={800000} step={50000} value={[sim.dividends]} onValueChange={([v]) => patch({ dividends: v })} aria-label="Dividendes versés" />
        </label>
      )}
      {id === "cii" && active && (
        <label>
          Dépenses {eur(sim.ciiSpend)} · crédit {eur(now.cii)}
          <Slider className="my-2" min={0} max={600000} step={20000} value={[sim.ciiSpend]} onValueChange={([v]) => patch({ ciiSpend: v })} aria-label="Dépenses d'innovation" />
        </label>
      )}
      {id === "depreciation" && active && (
        <label>
          Achat {eur(sim.assetCost)} · {sim.assetYears} ans · dotation {eur(now.depreciation)}
          <Slider className="my-2" min={50000} max={500000} step={10000} value={[sim.assetCost]} onValueChange={([v]) => patch({ assetCost: v })} aria-label="Prix d'achat de l'actif" />
        </label>
      )}
      {id === "merger" && active && (
        <label>
          Impôt immédiat {eur(now.mergerNow)} · reporté {eur(now.mergerLater)}
          <Button variant="outline" size="sm" className="self-start" onClick={() => patch({ mergerDefer: !sim.mergerDefer })}>
            {sim.mergerDefer ? "Report" : "Immédiat"}
          </Button>
        </label>
      )}
      {id === "apport" && active && (
        <label>
          Cash de cession {eur(now.apportCash)} · impôt {eur(now.apportTaxDue + now.apportDeferred)}
          <Button variant="outline" size="sm" className="self-start" onClick={() => patch({ apportEligible: !sim.apportEligible })}>
            {sim.apportEligible ? "En report" : "Dû maintenant"}
          </Button>
        </label>
      )}
      {id === "lbo" && active && (
        <label>
          Intérêts {eur(now.interest)} · dont {eur(now.denied)} non déductibles · dette restante {eur(now.debtLeft)}
          <Slider className="my-2" min={0} max={4000000} step={100000} value={[sim.lboPrincipal]} onValueChange={([v]) => patch({ lboPrincipal: v })} aria-label="Montant emprunté" />
        </label>
      )}
      {id === "treaty" && active && (
        <label>
          {sim.treatyCountry} · crédit {eur(now.treatyCredit)} · impôt étranger {eur(now.foreignTax)}
          <Select value={sim.treatyCountry} onValueChange={(v) => patch({ treatyCountry: v })}>
            <SelectTrigger className="my-2 w-full" aria-label="Pays de la convention">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["Allemagne", "Pays-Bas", "Espagne", "États-Unis"].map((country) => (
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
            {sim.andorraOffence ? "Infraction dans le dossier" : "Pas d'infraction constatée"}
          </Button>
        </label>
      )}
    </aside>
  );
}

function story(id: BrickId, sim: SimState, now: Statement) {
  if (id === "parent") return `Dividende versé à une société mère. L'impôt est de ${eur(now.holdingTax)}, soit 5 % du dividende taxés à 25 %, au lieu de 30 % si Camille le touchait.`;
  if (id === "cii") return `Crédit d'impôt sur des dépenses de prototypes. Il baisse l'impôt société de ${eur(now.cii)}. Le chiffre d'affaires ne change pas.`;
  if (id === "depreciation") return `Le prix d'un équipement est étalé sur ${sim.assetYears} ans. Chaque année, ${eur(now.depreciation)} baissent le résultat, donc l'impôt.`;
  if (id === "merger") return `Deux sociétés n'en font plus qu'une. L'impôt sur la plus-value est de ${eur(now.mergerNow + now.mergerLater)}${sim.mergerDefer ? ", reporté" : ", payé tout de suite"}. Le report ne l'annule pas.`;
  if (id === "apport") return `Camille échange ses titres contre ${eur(now.apportCash)} de cash. L'impôt sur la plus-value est ${sim.apportEligible ? `reporté : ${eur(now.apportDeferred)}` : `payé maintenant : ${eur(now.apportTaxDue)}`}.`;
  if (id === "lbo") return `Achat d'une société avec un emprunt. La banque reçoit ${eur(now.interest)} d'intérêts. Une partie seulement baisse l'impôt.`;
  if (id === "treaty") return `Le même revenu est imposé en France et en ${sim.treatyCountry}. La France retire l'impôt déjà payé là-bas, ${eur(now.treatyCredit)}, pour ne pas taxer deux fois.`;
  if (id === "vat") return "TVA facturée aux clients et non reversée à l'État. Dans le dossier, 350 000 € restent chez Camille.";
  if (id === "hidden") return "Encaissements absents du chiffre d'affaires déclaré. Dans le dossier, 600 000 € arrivent chez Camille, et 150 000 € d'impôt manquent.";
  if (id === "residency") return "Revenus déclarés dans un pays où la personne ne vit pas. Le dossier retient 220 000 € d'impôt non payé.";
  if (id === "workforce") return "Travail payé sans déclaration. Le dossier voit 420 000 € sortir des comptes et 90 000 € de cotisations manquantes.";
  if (id === "abuse") return "La société paie des dépenses personnelles du dirigeant. Le dossier retient 310 000 €.";
  if (id === "creditfraud") return "Crédit d'impôt demandé sans les dépenses qui le justifieraient. Le dossier retient 180 000 €.";
  if (id === "andorra") return `Camille fait passer sa vie sur la holding. Dans le dossier, ${eur(ANDORRA_LIFE)} de dépenses personnelles sont payées par la société et arrivent chez elle.`;
  return "";
}
