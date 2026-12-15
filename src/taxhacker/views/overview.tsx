"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useMemo } from "react";
import { Scatter, ScatterChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import { StructureGraph } from "@/taxhacker/components/structure-graph";
import {
  books,
  currentTax,
  defaultConstraints,
  dossier,
  price,
  rank,
  RATES,
  scenarios,
  sources,
} from "@/taxhacker/data/engine";
import { eur, rate } from "@/taxhacker/lib/format";
import { thHref } from "@/taxhacker/lib/base";
import { useTaxHacker } from "@/taxhacker/state/store";
import { PALETTE } from "@/taxhacker/lib/palette";

const uncertaintyX = { low: 1, medium: 2, high: 3 };

export function OverviewView() {
  const { scanStatus, scanLines, runScan } = useTaxHacker();
  const priced = useMemo(() => scenarios.map(price), []);
  const phoenix = priced.find((s) => s.id === "phoenix")!;
  const ledger = priced.find((s) => s.id === "ledger")!;
  const open = rank(defaultConstraints).filter((s) => s.open);
  const scanned = scanStatus === "done";

  const metrics = [
    { label: "Current effective rate", value: rate(RATES.corporate), hint: "CGI art. 219, 25% on the mock profit" },
    { label: "Lowest modeled rate", value: rate(phoenix.etrUpper), hint: "Phoenix upper bound. Not validated." },
    { label: "Current annual tax", value: eur(currentTax), hint: `On €${(books.profitBeforeTax / 1_000_000).toFixed(1)}m profit` },
    { label: "Lowest modeled tax", value: eur(phoenix.upperTax), hint: "Only if licence + credit both survive" },
    { label: "Modeled annual delta", value: eur(phoenix.upperSaving), hint: "Upper bound, before the inspector's cut" },
    { label: "5-year surviving case", value: eur(ledger.fiveYearSurviving), hint: "Ledger, if the research file holds" },
    { label: "Scenarios priced", value: String(scenarios.length), hint: scanned ? "Scan finished" : "Waiting for the fiscal scan" },
    { label: "Sources attached", value: String(sources.length), hint: "Official URLs only. No invented citations." },
  ];

  const dots = priced.map((s) => ({
    x: uncertaintyX[s.uncertainty],
    y: s.upperSaving,
    z: 80,
    name: s.codename,
  }));

  return (
    <div className="th-term">
      <header className="th-term-head">
        <div>
          <p className="th-kicker">Reverse-engineer the company · simulated</p>
          <h1>{dossier.name}</h1>
          <p>
            {dossier.people} Profit before tax {eur(books.profitBeforeTax)}. {dossier.objective}
          </p>
        </div>
        <div className="th-top-actions">
          <Button asChild variant="outline">
            <Link href={thHref("/lab")}>Architecture lab</Link>
          </Button>
          <Button onClick={runScan} disabled={scanStatus === "running"}>
            {scanStatus === "running" ? "Scanning…" : scanStatus === "done" ? "Rerun fiscal scan" : "Run fiscal scan"}
          </Button>
        </div>
      </header>

      <div className="th-metrics">
        {metrics.map((m) => (
          <article key={m.label}>
            <span>{m.label}</span>
            <strong>{m.value}</strong>
            <small>{m.hint}</small>
          </article>
        ))}
      </div>

      <div className="th-split">
        <section className="th-card">
          <div className="th-card-h">
            <h2>Architectures</h2>
            <Link href={thHref("/scenarios/structure")}>Open the simulator</Link>
          </div>
          {scanned ? (
            <ol className="th-rank">
              {open.map((s, i) => (
                <li key={s.id}>
                  <em>{i + 1}</em>
                  <div>
                    <strong>{s.codename}</strong>
                    <span>{s.modeLabel}</span>
                    <p>{s.thesis}</p>
                  </div>
                  <div className="th-rank-num">
                    <b>{eur(s.upperSaving)}</b>
                    <small>upper bound / year</small>
                    <small>surviving {eur(s.survivingSaving)}</small>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="th-wait">The four architectures stay dark until the scan reads the seeded sources.</p>
          )}
          {scanLines.length > 0 && (
            <ol className="th-log">
              {scanLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
          )}
        </section>

        <section className="th-card">
          <div className="th-card-h">
            <h2>Frontier</h2>
            <span>uncertainty → savings</span>
          </div>
          {scanned ? (
          <div className="th-chart">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 12, right: 12, bottom: 8, left: 0 }}>
                <XAxis
                  dataKey="x"
                  type="number"
                  domain={[0.5, 3.5]}
                  ticks={[1, 2, 3]}
                  tickFormatter={(v) => (v === 1 ? "low" : v === 2 ? "med" : "high")}
                  stroke={PALETTE.muted}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  dataKey="y"
                  stroke={PALETTE.muted}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <ZAxis dataKey="z" range={[80, 80]} />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  contentStyle={{ background: PALETTE.card, border: `1.5px solid ${PALETTE.ink}`, borderRadius: 0, boxShadow: `3px 3px 0 ${PALETTE.ink}` }}
                  formatter={(v, key) => (key === "y" ? eur(Number(v)) : v)}
                  labelFormatter={() => "Modeled upper bound"}
                />
                <Scatter data={dots} fill={PALETTE.ink} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          ) : (
            <p className="th-wait">The frontier plots after the scan.</p>
          )}
          <StructureGraph nodes={scenarios[0].graph.nodes} edges={scenarios[0].graph.edges} />
          <p className="th-aside">Current graph. Alternative drawings are in the simulator. Nothing here is a filing position.</p>
        </section>
      </div>

      <section className="th-card">
        <div className="th-card-h">
          <h2>Fiscal intelligence</h2>
          <Link href={thHref("/law")}>All sources</Link>
        </div>
        <div className="th-feed">
          {sources.slice(0, 3).map((s) => (
            <a key={s.id} href={s.url} target="_blank" rel="noreferrer">
              <strong>{s.title}</strong>
              <span>
                Published {s.published} · Effective {s.effective}
              </span>
              <p>{s.note}</p>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
