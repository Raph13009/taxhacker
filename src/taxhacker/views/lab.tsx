"use client";

import { useMemo, useState } from "react";
import { FlowSankey } from "@/taxhacker/components/flow-sankey";
import { FootprintMap } from "@/taxhacker/components/footprint-map";
import { StructureFlow } from "@/taxhacker/components/structure-flow";
import {
  ANDORRA_LOSS,
  ANDORRA_POCKET,
  CEO_SALARY,
  baselineScore,
  bricks,
  defaultSim,
  investigator,
  priceSim,
  scoreOf,
  simBoard,
  simLinks,
  type BrickId,
  type BrickTone,
  type SimState,
} from "@/taxhacker/data/bricks";
import { eur, rate } from "@/taxhacker/lib/format";
import { PALETTE } from "@/taxhacker/lib/palette";

const lanes: { tone: BrickTone; title: string; line: string }[] = [
  { tone: "good", title: "Optimisation", line: "Légal. L'impôt peut baisser." },
  { tone: "warn", title: "Frontière", line: "Légal, avec un coût ou un impôt plus tard." },
  { tone: "bad", title: "Investigation", line: "Le cash de Camille gonfle. Le Trésor perd." },
];

export function LabView() {
  const [sim, setSim] = useState<SimState>(defaultSim);
  const [lane, setLane] = useState<BrickTone>("good");
  const price = useMemo(() => priceSim(sim), [sim]);
  const now = useMemo(() => scoreOf(sim, price), [sim, price]);
  const board = useMemo(() => simBoard(sim, price), [sim, price]);
  const on = (id: BrickId) => sim.active.includes(id);

  function toggle(id: BrickId) {
    setSim((current) => ({
      ...current,
      active: current.active.includes(id) ? current.active.filter((item) => item !== id) : [...current.active, id],
    }));
  }

  function patch(partial: Partial<SimState>) {
    setSim((current) => ({ ...current, ...partial }));
  }

  const rows = [
    { label: "Chiffre d'affaires", before: eur(baselineScore.revenue), after: eur(now.revenue), delta: now.revenue - baselineScore.revenue, kind: "money" as const, better: "up" as const },
    { label: "EBITDA", before: eur(baselineScore.ebitda), after: eur(now.ebitda), delta: now.ebitda - baselineScore.ebitda, kind: "money" as const, better: "up" as const },
    { label: "Impôt sur les sociétés", before: eur(baselineScore.tax), after: eur(now.tax), delta: now.tax - baselineScore.tax, kind: "money" as const, better: "down" as const },
    { label: "Taux effectif", before: rate(baselineScore.etr), after: rate(now.etr), delta: now.etr - baselineScore.etr, kind: "rate" as const, better: "down" as const },
    { label: "Résultat net", before: eur(baselineScore.net), after: eur(now.net), delta: now.net - baselineScore.net, kind: "money" as const, better: "up" as const },
    { label: "Trésorerie", before: eur(baselineScore.cash), after: eur(now.cash), delta: now.cash - baselineScore.cash, kind: "money" as const, better: "up" as const },
  ];
  const ceoDelta = now.ceo - baselineScore.ceo;

  return (
    <div className="th-term th-lab">
      <header className="th-lab-hero">
        <p>Nordlys SAS · la référence, c'est Camille</p>
        <h1>Ce qui change quand tu poses une brique.</h1>
      </header>

      <aside className="th-camille">
        <div>
          <p>Camille · cash de l'année</p>
          <strong>{eur(now.ceo)}</strong>
        </div>
        <div>
          <p>Départ</p>
          <b>{eur(baselineScore.ceo)}</b>
        </div>
        <div>
          <p>Écart</p>
          <b data-move={ceoDelta > 0 ? "up" : ceoDelta < 0 ? "down" : "flat"}>
            {ceoDelta === 0 ? "—" : `${ceoDelta > 0 ? "+" : ""}${eur(ceoDelta)}`}
          </b>
        </div>
        <div>
          <p>Dont enquête</p>
          <b data-move={price.pocket > 0 ? "down" : "flat"}>{price.pocket > 0 ? `+${eur(price.pocket)}` : "—"}</b>
        </div>
      </aside>

      <table className="th-score">
        <thead>
          <tr>
            <th>Indicateur</th>
            <th>Départ</th>
            <th>Avec les briques</th>
            <th>Écart</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const flat = row.delta === 0;
            const good = !flat && (row.better === "up" ? row.delta > 0 : row.delta < 0);
            const text = row.kind === "rate"
              ? `${row.delta > 0 ? "+" : row.delta < 0 ? "−" : ""}${Math.abs(row.delta * 100).toFixed(1)} pt`
              : `${row.delta > 0 ? "+" : ""}${eur(row.delta)}`;
            return (
              <tr key={row.label}>
                <th>{row.label}</th>
                <td>{row.before}</td>
                <td>{row.after}</td>
                <td data-move={flat ? "flat" : good ? "up" : "down"}>{flat ? "—" : text}</td>
              </tr>
            );
          })}
          <tr className="is-risk">
            <th>Préjudice fictif</th>
            <td>{eur(0)}</td>
            <td>{eur(now.prejudice)}</td>
            <td data-move={now.prejudice > 0 ? "down" : "flat"}>{now.prejudice > 0 ? `+${eur(now.prejudice)}` : "—"}</td>
          </tr>
        </tbody>
      </table>
      <p className="th-score-note">
        Le salaire de {eur(CEO_SALARY)} est déjà dans l'EBITDA. Le cash d'enquête est chez Camille, pas dans la trésorerie de la société. Le préjudice est la perte du Trésor.
      </p>

      <div className="th-lanes" role="tablist">
        {lanes.map((item) => {
          const count = bricks.filter((brick) => brick.tone === item.tone && on(brick.id)).length;
          return (
            <button key={item.tone} type="button" data-tone={item.tone} data-on={lane === item.tone} onClick={() => setLane(item.tone)}>
              <strong>{item.title}</strong>
              <span>{item.line}</span>
              <em>{count === 0 ? "Aucune posée" : `${count} posée${count > 1 ? "s" : ""}`}</em>
            </button>
          );
        })}
      </div>

      <div className="th-bricks">
        {bricks.filter((item) => item.tone === lane).map((item) => (
          <article key={item.id} data-tone={item.tone} data-on={on(item.id)}>
            <header>
              <div>
                <strong>{item.title}</strong>
                <span>{item.note}</span>
              </div>
              <button type="button" className="th-switch" aria-label={item.title} aria-pressed={on(item.id)} onClick={() => toggle(item.id)}>
                <i />
              </button>
            </header>
            {on(item.id) && <BrickControls id={item.id} sim={sim} price={price} patch={patch} />}
          </article>
        ))}
      </div>

      {price.red.length > 0 && <p className="th-investigator">{investigator(sim, price)}</p>}

      <section className="th-stage th-stage-wide">
        <StructureFlow nodes={board.nodes} edges={board.edges} height={420} edgeStroke={price.red.length > 0 ? PALETTE.danger : PALETTE.success} />
      </section>

      {(on("treaty") || on("andorra")) && (
        <FootprintMap treaty={on("treaty") ? sim.treatyCountry : null} andorra={on("andorra")} andorraHot={on("andorra") && sim.andorraOffence} />
      )}

      <section className="th-waterfall">
        <div className="th-card-h">
          <h2>Où part l'argent</h2>
          <span>Même chiffre d'affaires, répartition différente</span>
        </div>
        <FlowSankey links={simLinks(price)} />
      </section>
    </div>
  );
}

function BrickControls({
  id,
  sim,
  price,
  patch,
}: {
  id: BrickId;
  sim: SimState;
  price: ReturnType<typeof priceSim>;
  patch: (partial: Partial<SimState>) => void;
}) {
  if (id === "parent") {
    return (
      <label>
        Dividendes reçus {eur(sim.dividends)}
        <input type="range" min={0} max={1000000} step={50000} value={sim.dividends} onChange={(event) => patch({ dividends: Number(event.target.value) })} />
        <span>{eur(price.holdingTax)} d'impôt holding, au lieu de {eur(price.holdingTaxFull)} sans le régime.</span>
      </label>
    );
  }
  if (id === "cii") {
    return (
      <label>
        Dépenses {eur(sim.ciiSpend)} · crédit {eur(price.cii)}
        <input type="range" min={0} max={600000} step={20000} value={sim.ciiSpend} onChange={(event) => patch({ ciiSpend: Number(event.target.value) })} />
      </label>
    );
  }
  if (id === "depreciation") {
    return (
      <label>
        {eur(sim.assetCost)} sur {sim.assetYears} ans · dotation {eur(price.depreciation)}
        <input type="range" min={50000} max={500000} step={10000} value={sim.assetCost} onChange={(event) => patch({ assetCost: Number(event.target.value) })} />
        <input type="range" min={2} max={10} step={1} value={sim.assetYears} onChange={(event) => patch({ assetYears: Number(event.target.value) })} />
      </label>
    );
  }
  if (id === "merger") {
    return (
      <label>
        Plus-value {eur(sim.mergerLatent)} · dû maintenant {eur(price.mergerNow)} · reporté {eur(price.mergerLater)}
        <input type="range" min={0} max={1000000} step={50000} value={sim.mergerLatent} onChange={(event) => patch({ mergerLatent: Number(event.target.value) })} />
        <button type="button" className="th-btn" onClick={() => patch({ mergerDefer: !sim.mergerDefer })}>
          {sim.mergerDefer ? "Report appliqué" : "Imposition immédiate"}
        </button>
      </label>
    );
  }
  if (id === "apport") {
    return (
      <label>
        Titres {eur(sim.shareValue)} · impôt personnel {eur(price.personalTax)} {sim.apportEligible ? "en report" : "dû maintenant"}
        <input type="range" min={200000} max={2000000} step={50000} value={sim.shareValue} onChange={(event) => patch({ shareValue: Number(event.target.value) })} />
        <button type="button" className="th-btn" onClick={() => patch({ apportEligible: !sim.apportEligible })}>
          {sim.apportEligible ? "Éligible au report" : "Non éligible"}
        </button>
      </label>
    );
  }
  if (id === "lbo") {
    return (
      <label>
        Emprunt {eur(sim.lboPrincipal)} · intérêts {eur(price.interest)} · coût net {eur(price.netInterestCost)}
        <input type="range" min={0} max={4000000} step={100000} value={sim.lboPrincipal} onChange={(event) => patch({ lboPrincipal: Number(event.target.value) })} />
        <input type="range" min={0.02} max={0.1} step={0.005} value={sim.lboRate} onChange={(event) => patch({ lboRate: Number(event.target.value) })} />
      </label>
    );
  }
  if (id === "treaty") {
    return (
      <label>
        Double imposition évitée {eur(price.doubleTaxAvoided)}
        <select value={sim.treatyCountry} onChange={(event) => patch({ treatyCountry: event.target.value })}>
          {["Allemagne", "Pays-Bas", "Espagne", "États-Unis"].map((country) => (
            <option key={country}>{country}</option>
          ))}
        </select>
        <input type="range" min={0} max={200000} step={5000} value={sim.foreignTax} onChange={(event) => patch({ foreignTax: Number(event.target.value) })} />
      </label>
    );
  }
  if (id === "andorra") {
    return (
      <label>
        <button type="button" className="th-btn" onClick={() => patch({ andorraOffence: !sim.andorraOffence })}>
          {sim.andorraOffence ? "Sans substance : signal rouge" : "Substance à examiner"}
        </button>
        <span>{sim.andorraOffence ? `Camille +${eur(ANDORRA_POCKET)}. Préjudice fictif ${eur(ANDORRA_LOSS)}. Détenir la société n'est pas, à lui seul, une infraction.` : "Pas un drapeau rouge. Convention fiscale et échanges d'informations."}</span>
      </label>
    );
  }
  const meta = bricks.find((item) => item.id === id);
  return <p>{meta?.pocket ? `Camille +${eur(meta.pocket)}. Préjudice fictif ${eur(meta.loss ?? 0)}. Constat du dossier, pas une méthode.` : null}</p>;
}
