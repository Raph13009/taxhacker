"use client";

import { useMemo, useState } from "react";
import { FlowSankey } from "@/taxhacker/components/flow-sankey";
import { FootprintMap } from "@/taxhacker/components/footprint-map";
import { StructureFlow } from "@/taxhacker/components/structure-flow";
import {
  BASE_SALARY,
  BOOKS,
  baselineBoard,
  baselineCash,
  baselineLinks,
  baselineTax,
  caseLibrary,
  defaultLaw,
  evidenceBoard,
  evidenceLibrary,
  investigatorNote,
  lawBoard,
  lawLibrary,
  lawLinks,
  priceLaw,
  suspectedLoss,
  type EvidenceId,
  type LawId,
  type LawState,
} from "@/taxhacker/data/trio";
import { eur, rate } from "@/taxhacker/lib/format";

type Mode = "normal" | "aggressive" | "dark";

export function LabView() {
  const [mode, setMode] = useState<Mode>("aggressive");
  const [law, setLaw] = useState<LawState>(defaultLaw);
  const [flags, setFlags] = useState<EvidenceId[]>(["invoice"]);
  const [selectedFlag, setSelectedFlag] = useState<EvidenceId>("invoice");
  const price = useMemo(() => priceLaw(law), [law]);
  const lawful = useMemo(() => lawBoard(law, price), [law, price]);
  const crime = useMemo(() => evidenceBoard(flags), [flags]);
  const loss = suspectedLoss(flags);

  function toggleLaw(id: LawId) {
    setLaw((current) => ({
      ...current,
      active: current.active.includes(id) ? current.active.filter((item) => item !== id) : [...current.active, id],
    }));
  }

  function addFlag(id: EvidenceId) {
    setFlags((current) => (current.includes(id) ? current : [...current, id]));
    setSelectedFlag(id);
    setMode("dark");
  }

  function toggleFlag(id: EvidenceId) {
    setFlags((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
    setSelectedFlag(id);
  }

  const sankey = mode === "normal" ? baselineLinks() : mode === "aggressive" ? lawLinks(price) : [
    { source: "Revenue", target: "Operating costs", value: BOOKS.revenue - BOOKS.profit },
    { source: "Revenue", target: "Declared tax", value: baselineTax },
    { source: "Revenue", target: "Suspected loss", value: loss },
  ].filter((link) => link.value > 0);

  return (
    <div className="th-term">
      <header className="th-lab-hero">
        <p>Sandbox · fictional company · hypothetical maths</p>
        <h1>How far can you legally reduce your taxes?</h1>
      </header>

      <div className="th-modes" role="tablist">
        <button type="button" data-on={mode === "normal"} onClick={() => setMode("normal")}>Normal</button>
        <button type="button" data-on={mode === "aggressive"} onClick={() => setMode("aggressive")}>Aggressive, lawful</button>
        <button type="button" data-on={mode === "dark"} onClick={() => setMode("dark")}>Dark side · investigation</button>
      </div>

      {mode === "normal" && (
        <div className="th-lab-main">
          <StructureFlow nodes={baselineBoard.nodes} edges={baselineBoard.edges} height={420} />
          <aside className="th-verdict">
            <p>Baseline</p>
            <h2>{eur(baselineTax)}</h2>
            <p>Ordinary French SAS. Cash kept {eur(baselineCash)}. Rate {rate(BOOKS.rate)}. Nothing has been redesigned.</p>
          </aside>
        </div>
      )}

      {mode === "aggressive" && (
        <>
          <div className="th-builder">
            <div className="th-palette">
              {lawLibrary.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  draggable
                  data-on={law.active.includes(item.id)}
                  onDragStart={(event) => event.dataTransfer.setData("law", item.id)}
                  onClick={() => toggleLaw(item.id)}
                >
                  <strong>{item.title}</strong>
                  <span>{item.note}</span>
                </button>
              ))}
            </div>
            <div
              className="th-stage"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const id = event.dataTransfer.getData("law") as LawId;
                if (id && !law.active.includes(id)) toggleLaw(id);
              }}
            >
              <StructureFlow nodes={lawful.nodes} edges={lawful.edges} height={460} edgeStroke="#3ddc97" />
            </div>
            <aside className="th-verdict" data-tone={price.savings > 0 ? "good" : "warn"}>
              <p>Versus today</p>
              <h2>{eur(price.savings)}</h2>
              <p>Tax {eur(baselineTax)} → {eur(price.tax)}. Cash {eur(baselineCash)} → {eur(price.cash)}. Rate {rate(price.etr)}.</p>
              <p>Interest {eur(price.interest)}, of which {eur(price.denied)} is outside the 30% cap. Holding {eur(price.holding)}. Office {eur(price.office)}.</p>
              {law.active.includes("ip") && <p className="th-reject">The licence rate is not in the total. Customers buy subscriptions.</p>}
              {law.active.includes("pay") && (
                <label>
                  Founder salary {eur(law.salary)}
                  <input type="range" min={80000} max={280000} step={10000} value={law.salary} onChange={(event) => setLaw({ ...law, salary: Number(event.target.value) })} />
                  <span>Baseline {eur(BASE_SALARY)}. Employer charges are a 45% model input.</span>
                </label>
              )}
              {law.active.includes("debt") && (
                <label>
                  Principal {eur(law.principal)}
                  <input type="range" min={0} max={2000000} step={100000} value={law.principal} onChange={(event) => setLaw({ ...law, principal: Number(event.target.value) })} />
                </label>
              )}
              {law.active.includes("office") && (
                <label>
                  Berlin staff {law.berlinStaff}
                  <input type="range" min={1} max={12} step={1} value={law.berlinStaff} onChange={(event) => setLaw({ ...law, berlinStaff: Number(event.target.value) })} />
                </label>
              )}
              {law.active.includes("retain") && (
                <label>
                  Dividend {eur(law.distribution)} · personal tax {eur(price.personalTax)} at a 30% model rate
                  <input type="range" min={0} max={400000} step={20000} value={law.distribution} onChange={(event) => setLaw({ ...law, distribution: Number(event.target.value) })} />
                </label>
              )}
            </aside>
          </div>
          <FootprintMap berlin={law.active.includes("office")} flagged={false} />
        </>
      )}

      {mode === "dark" && (
        <>
          <div className="th-builder">
            <div className="th-palette">
              {evidenceLibrary.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  draggable
                  data-on={flags.includes(item.id)}
                  onDragStart={(event) => event.dataTransfer.setData("flag", item.id)}
                  onClick={() => toggleFlag(item.id)}
                >
                  <strong>{item.title}</strong>
                  <span>{item.flag}</span>
                </button>
              ))}
            </div>
            <div
              className="th-stage"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const id = event.dataTransfer.getData("flag") as EvidenceId;
                if (id) addFlag(id);
              }}
            >
              <StructureFlow
                nodes={crime.nodes}
                edges={crime.edges}
                height={460}
                edgeStroke="#e07a6a"
                onSelect={(id) => {
                  if (evidenceLibrary.some((item) => item.id === id)) setSelectedFlag(id as EvidenceId);
                }}
              />
            </div>
            <aside className="th-verdict" data-tone="bad">
              <p>Investigator</p>
              <h2>{eur(loss)}</h2>
              <p>{investigatorNote(flags)}</p>
              <p className="th-reject">Suspected loss, not a saving. Exposure is reassessment, penalties, and possible prosecution.</p>
              <p>{evidenceLibrary.find((item) => item.id === selectedFlag)?.flag}</p>
              <button type="button" className="th-btn" onClick={() => setFlags([])}>Clear the board</button>
            </aside>
          </div>
          <div className="th-cases">
            {caseLibrary.map((item) => (
              <article key={item.id}>
                <p>{item.status}</p>
                <h2>{item.title}</h2>
                <p>{item.fact}</p>
                <p>{item.limit}</p>
                {item.adds && (
                  <button type="button" className="th-btn" onClick={() => addFlag(item.adds)}>
                    Add the generic flag
                  </button>
                )}
              </article>
            ))}
          </div>
          <FootprintMap berlin={false} flagged={flags.length > 0} />
        </>
      )}

      <section className="th-waterfall">
        <div className="th-card-h">
          <h2>{mode === "dark" ? "Suspected split" : "Where the money goes"}</h2>
          <span>Hypothetical</span>
        </div>
        <FlowSankey links={sankey} />
      </section>
    </div>
  );
}
