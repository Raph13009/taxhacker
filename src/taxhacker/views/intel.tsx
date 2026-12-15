"use client";

import { Button } from "@/components/ui/button";
import { sources } from "@/taxhacker/data/engine";
import { useTaxHacker } from "@/taxhacker/state/store";

export function IntelView() {
  const { scanStatus, scanLines, runScan } = useTaxHacker();

  return (
    <div className="th-term">
      <header className="th-term-head">
        <div>
          <p className="th-kicker">Fiscal intelligence · seeded public sources</p>
          <h1>What the scan is allowed to read</h1>
          <p>
            Apify, pgvector and a live BOFiP crawl are not connected. These rows are the corpus. Each one has a real
            URL. No decree was written by the model.
          </p>
        </div>
        <Button onClick={runScan} disabled={scanStatus === "running"}>
          {scanStatus === "running" ? "Scanning…" : "Run fiscal scan"}
        </Button>
      </header>
      {scanLines.length > 0 && (
        <ol className="th-log">
          {scanLines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      )}
      <div className="th-feed th-feed-full">
        {sources.map((s) => (
          <a key={s.id} href={s.url} target="_blank" rel="noreferrer">
            <strong>{s.title}</strong>
            <span>
              Published {s.published} · Effective {s.effective}
            </span>
            <p>{s.note}</p>
          </a>
        ))}
      </div>
    </div>
  );
}
