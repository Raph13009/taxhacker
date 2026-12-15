"use client";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useMemo, useState } from "react";
import { FlowSankey } from "@/taxhacker/components/flow-sankey";
import { FootprintMap } from "@/taxhacker/components/footprint-map";
import { StructureFlow } from "@/taxhacker/components/structure-flow";
import {
  ANDORRA_LOSS,
  ANDORRA_POCKET,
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

/** Accessible names for the brick sliders (Radix thumbs are not tied to the wrapping label). */
const SLIDER_LABEL: Partial<Record<keyof SimState, string>> = {
  dividends: "Dividendes reçus",
  ciiSpend: "Dépenses d'innovation",
  assetCost: "Coût de l'actif",
  assetYears: "Durée d'amortissement",
  mergerLatent: "Plus-value latente",
  shareValue: "Valeur des titres",
  lboPrincipal: "Montant emprunté",
  lboRate: "Taux d'intérêt",
  foreignTax: "Impôt payé à l'étranger",
};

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
  const ebitdaDelta = now.ebitda - baselineScore.ebitda;
  const lawfulCeo = ceoDelta - price.pocket;
  const ceoMove = price.pocket > 0 ? "risk" : lawfulCeo > 0 ? "up" : lawfulCeo < 0 ? "down" : "flat";

  return (
    <div className="th-term th-lab">
      <aside className="th-camille">
        <article>
          <div>
            <p>EBITDA</p>
            <strong>{eur(now.ebitda)}</strong>
          </div>
          <div>
            <p>Départ</p>
            <b>{eur(baselineScore.ebitda)}</b>
          </div>
          <div>
            <p>Écart</p>
            <b data-move={ebitdaDelta > 0 ? "up" : ebitdaDelta < 0 ? "down" : "flat"}>
              {ebitdaDelta === 0 ? "—" : `${ebitdaDelta > 0 ? "+" : ""}${eur(ebitdaDelta)}`}
            </b>
          </div>
        </article>
        <article>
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
            <b data-move={ceoMove}>
              {ceoDelta === 0 ? "—" : `${ceoDelta > 0 ? "+" : ""}${eur(ceoDelta)}`}
            </b>
          </div>
        </article>
      </aside>

      <div className="th-lab-fit">
        <div className="th-lab-side">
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
            <td data-move={now.prejudice > 0 ? "risk" : "flat"}>{now.prejudice > 0 ? eur(now.prejudice) : "—"}</td>
          </tr>
        </tbody>
      </table>
      <div className="th-lanes" role="tablist">
        {lanes.map((item) => {
          const count = bricks.filter((brick) => brick.tone === item.tone && on(brick.id)).length;
          return (
            <button key={item.tone} type="button" data-tone={item.tone} data-on={lane === item.tone} onClick={() => setLane(item.tone)}>
              <strong>{item.title}</strong>
              <em>{count}</em>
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
              <Switch aria-label={item.title} checked={on(item.id)} onCheckedChange={() => toggle(item.id)} />
            </header>
            {on(item.id) && <BrickControls id={item.id} sim={sim} price={price} patch={patch} />}
          </article>
        ))}
      </div>

        </div>
        <div className="th-lab-graph">
          <StructureFlow
            key={board.nodes.map((node) => node.id).join("-")}
            nodes={board.nodes}
            edges={board.edges}
            height={460}
            edgeStroke={price.red.length > 0 ? PALETTE.danger : PALETTE.success}
          />
          <FlowSankey links={simLinks(price)} height={150} />
          {price.red.length > 0 && <p className="th-investigator">{investigator(sim, price)}</p>}
          {(on("treaty") || on("andorra")) && (
            <FootprintMap treaty={on("treaty") ? sim.treatyCountry : null} andorra={on("andorra")} andorraHot={on("andorra") && sim.andorraOffence} />
          )}
        </div>
      </div>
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
        <Slider className="my-2" min={0} max={1000000} step={50000} value={[sim.dividends]} onValueChange={([v]) => patch({ dividends: v })} aria-label={SLIDER_LABEL.dividends} />
        <span>{eur(price.holdingTax)} d'impôt holding, au lieu de {eur(price.holdingTaxFull)} sans le régime.</span>
      </label>
    );
  }
  if (id === "cii") {
    return (
      <label>
        Dépenses {eur(sim.ciiSpend)} · crédit {eur(price.cii)}
        <Slider className="my-2" min={0} max={600000} step={20000} value={[sim.ciiSpend]} onValueChange={([v]) => patch({ ciiSpend: v })} aria-label={SLIDER_LABEL.ciiSpend} />
      </label>
    );
  }
  if (id === "depreciation") {
    return (
      <label>
        {eur(sim.assetCost)} sur {sim.assetYears} ans · dotation {eur(price.depreciation)}
        <Slider className="my-2" min={50000} max={500000} step={10000} value={[sim.assetCost]} onValueChange={([v]) => patch({ assetCost: v })} aria-label={SLIDER_LABEL.assetCost} />
        <Slider className="my-2" min={2} max={10} step={1} value={[sim.assetYears]} onValueChange={([v]) => patch({ assetYears: v })} aria-label={SLIDER_LABEL.assetYears} />
      </label>
    );
  }
  if (id === "merger") {
    return (
      <label>
        Plus-value {eur(sim.mergerLatent)} · dû maintenant {eur(price.mergerNow)} · reporté {eur(price.mergerLater)}
        <Slider className="my-2" min={0} max={1000000} step={50000} value={[sim.mergerLatent]} onValueChange={([v]) => patch({ mergerLatent: v })} aria-label={SLIDER_LABEL.mergerLatent} />
        <Button variant="outline" size="sm" className="self-start" onClick={() => patch({ mergerDefer: !sim.mergerDefer })}>
          {sim.mergerDefer ? "Report appliqué" : "Imposition immédiate"}
        </Button>
      </label>
    );
  }
  if (id === "apport") {
    return (
      <label>
        Titres {eur(sim.shareValue)} · impôt personnel {eur(price.personalTax)} {sim.apportEligible ? "en report" : "dû maintenant"}
        <Slider className="my-2" min={200000} max={2000000} step={50000} value={[sim.shareValue]} onValueChange={([v]) => patch({ shareValue: v })} aria-label={SLIDER_LABEL.shareValue} />
        <Button variant="outline" size="sm" className="self-start" onClick={() => patch({ apportEligible: !sim.apportEligible })}>
          {sim.apportEligible ? "Éligible au report" : "Non éligible"}
        </Button>
      </label>
    );
  }
  if (id === "lbo") {
    return (
      <label>
        Emprunt {eur(sim.lboPrincipal)} · intérêts {eur(price.interest)} · coût net {eur(price.netInterestCost)}
        <Slider className="my-2" min={0} max={4000000} step={100000} value={[sim.lboPrincipal]} onValueChange={([v]) => patch({ lboPrincipal: v })} aria-label={SLIDER_LABEL.lboPrincipal} />
        <Slider className="my-2" min={0.02} max={0.1} step={0.005} value={[sim.lboRate]} onValueChange={([v]) => patch({ lboRate: v })} aria-label={SLIDER_LABEL.lboRate} />
      </label>
    );
  }
  if (id === "treaty") {
    return (
      <label>
        Double imposition évitée {eur(price.doubleTaxAvoided)}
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
        <Slider className="my-2" min={0} max={200000} step={5000} value={[sim.foreignTax]} onValueChange={([v]) => patch({ foreignTax: v })} aria-label={SLIDER_LABEL.foreignTax} />
      </label>
    );
  }
  if (id === "andorra") {
    return (
      <label>
        <Button variant="outline" size="sm" className="self-start" onClick={() => patch({ andorraOffence: !sim.andorraOffence })}>
          {sim.andorraOffence ? "Sans substance : signal rouge" : "Substance à examiner"}
        </Button>
        <span>{sim.andorraOffence ? `Camille +${eur(ANDORRA_POCKET)}. Préjudice fictif ${eur(ANDORRA_LOSS)}. Détenir la société n'est pas, à lui seul, une infraction.` : "Pas un drapeau rouge. Convention fiscale et échanges d'informations."}</span>
      </label>
    );
  }
  const meta = bricks.find((item) => item.id === id);
  return <p>{meta?.pocket ? `Camille +${eur(meta.pocket)}. Préjudice fictif ${eur(meta.loss ?? 0)}. Constat du dossier, pas une méthode.` : null}</p>;
}
