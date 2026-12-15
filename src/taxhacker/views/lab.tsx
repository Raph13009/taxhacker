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
  findings,
  flowOf,
  simulate,
  without,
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

  const alone = useMemo(() => {
    const off = simulate(without(sim, selected));
    const withIt = simulate({ ...sim, active: sim.active.includes(selected) ? sim.active : [...sim.active, selected] });
    return { off, withIt };
  }, [sim, selected]);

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
          kicker="Camille"
          a="Revenu après impôt"
          a0={baseline.founderIncome}
          a1={now.founderIncome}
          b="Patrimoine"
          b0={baseline.founderWealth}
          b1={now.founderWealth}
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
          <FlowSankey links={flowOf(now)} height={300} />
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

        <ModuleCard id={selected} sim={sim} now={now} off={alone.off} on={alone.withIt} patch={patch} />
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
          <Row label="Revenu de Camille" before={baseline.founderIncome} after={now.founderIncome} />
          <Row label="Patrimoine de Camille" before={baseline.founderWealth} after={now.founderWealth} />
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
}: {
  kicker: string;
  a: string;
  a0: number;
  a1: number;
  b: string;
  b0: number;
  b1: number;
  invert?: boolean;
}) {
  return (
    <article className="th-face">
      <p>{kicker}</p>
      <div>
        <span>{a}</span>
        <strong>{eur(a1)}</strong>
        <em data-move={move(a1 - a0, invert)}>{gap(a1 - a0)}</em>
      </div>
      <div>
        <span>{b}</span>
        <strong>{eur(b1)}</strong>
        <em data-move={move(b1 - b0, invert)}>{gap(b1 - b0)}</em>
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
  off,
  on,
  patch,
}: {
  id: BrickId;
  sim: SimState;
  now: Statement;
  off: Statement;
  on: Statement;
  patch: (partial: Partial<SimState>) => void;
}) {
  const active = sim.active.includes(id);
  const cash = on.companyCash - off.companyCash;
  const wealth = on.founderWealth - off.founderWealth;
  const gov = on.government - off.government;
  const copy = story(id, sim, on);
  return (
    <aside className="th-module" data-tone={bricks.find((item) => item.id === id)?.tone}>
      <p>{active ? "Activée" : "Éteinte"}</p>
      <h2>{bricks.find((item) => item.id === id)?.title}</h2>
      <p>{copy.what}</p>
      <p>{copy.who}</p>
      <p>{copy.tax}</p>
      <p className="th-impact">
        Cash société {gap(cash)} · Patrimoine {gap(wealth)} · État {gap(gov)}
      </p>
      <p>{copy.law}</p>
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
  if (id === "parent") {
    return {
      what: `La société verse ${eur(now.dividends)}. Ce cash sort de Nordlys.`,
      who: `La holding garde ${eur(now.holdingKept)}. Camille ne le reçoit pas : c'est du patrimoine, pas du revenu.`,
      tax: `L'État prend ${eur(now.holdingTax)} (5 % du dividende à 25 %), au lieu de 30 % si Camille le touchait.`,
      law: "Il faut une société mère qui détient assez de la fille, assez longtemps. Le régime n'efface pas l'impôt déjà payé par Nordlys.",
    };
  }
  if (id === "cii") {
    return {
      what: `Le crédit de ${eur(now.cii)} baisse l'impôt société. Le chiffre d'affaires ne change pas.`,
      who: "L'État encaisse moins. La société garde le même montant en trésorerie.",
      tax: "C'est une économie d'impôt, pas du chiffre en plus.",
      law: "PME, 20 % des dépenses de prototypes ou d'installations pilotes, plafond 400 000 €. Les mêmes euros ne peuvent pas aussi faire un crédit recherche.",
    };
  }
  if (id === "depreciation") {
    return {
      what: `L'achat de ${eur(now.assetSpend)} sort de la caisse. La dotation de ${eur(now.depreciation)} baisse le résultat, pas le cash une seconde fois.`,
      who: "Le vendeur de l'actif reçoit le prix. L'État perd l'impôt sur la dotation, soit un quart.",
      tax: "Le patrimoine de la société échange du cash contre un actif. Le seul gain est l'impôt en moins.",
      law: "Le bien doit être amortissable, utilisé pour l'activité, et la durée doit coller à son usage.",
    };
  }
  if (id === "merger") {
    return {
      what: `Les charges baissent de ${eur(now.mergerOps)}, hypothèse de gestion. La fusion coûte ${eur(now.mergerCost)}.`,
      who: "La société garde l'économie nette. L'impôt sur la plus-value latente est de " + eur(now.mergerNow + now.mergerLater) + (sim.mergerDefer ? ", reporté." : ", dû maintenant."),
      tax: "Reporter n'annule pas l'impôt. Seule la baisse de charges crée de la valeur.",
      law: "Le report suppose une fusion qui remplit les conditions légales. Ce modèle ne les vérifie pas.",
    };
  }
  if (id === "apport") {
    return {
      what: `Camille reçoit ${eur(now.apportCash)} en cash. Les titres quittent son patrimoine : ce n'est pas un revenu d'activité.`,
      who: "L'acheteur paie le prix. L'État prend l'impôt sur la plus-value, maintenant ou plus tard.",
      tax: sim.apportEligible ? `Impôt de ${eur(now.apportDeferred)} en report. Il reste dû.` : `Impôt de ${eur(now.apportTaxDue)} payé tout de suite.`,
      law: "Le report exige un réinvestissement. Il ne transforme pas la vente en exonération.",
    };
  }
  if (id === "lbo") {
    return {
      what: `La banque reçoit ${eur(now.interest)} d'intérêts et ${eur(now.repayment)} de capital. Le capital ne réduit pas le résultat.`,
      who: "L'État rend un quart des intérêts déductibles, soit moins que le coût. Le reste, " + eur(now.denied) + ", n'est pas déductible.",
      tax: "Emprunter n'enrichit pas. L'économie d'impôt est plus petite que l'intérêt versé.",
      law: "Les intérêts ne sont déductibles que jusqu'à 30 % du résultat, dans ce modèle simplifié.",
    };
  }
  if (id === "treaty") {
    return {
      what: `${sim.treatyCountry} encaisse ${eur(now.foreignTax)}. La France baisse son impôt de ${eur(now.treatyCredit)}.`,
      who: "Les deux États se partagent le même revenu. La société ne gagne rien si l'impôt étranger reste sous l'impôt français sur cette part.",
      tax: "Éviter la double imposition n'est pas une création de richesse.",
      law: "Il faut une activité réelle dans le pays et une convention applicable à ce revenu.",
    };
  }
  if (id === "andorra") {
    return {
      what: "Cette brique ne change ni le résultat, ni le cash, ni l'impôt déclaré.",
      who: sim.andorraOffence ? "Le dossier fictif rattache des fonds à une holding sans substance." : "Aucun constat d'infraction.",
      tax: "Le préjudice n'entre pas dans les trois comptes du haut.",
      law: "Une holding en Andorre n'est pas illégale. La France et Andorre ont une convention et échangent des informations.",
    };
  }
  return {
    what: "Ce module n'entre pas dans le calcul déclaré.",
    who: "Les montants du dossier sont des constats, pas des curseurs de gain.",
    tax: "Le résultat, le cash et l'impôt du haut restent ceux du modèle légal.",
    law: "La suite du dossier est un redressement, des pénalités, et éventuellement des poursuites.",
  };
}
