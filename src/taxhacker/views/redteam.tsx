"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { price, scenarios, sources } from "@/taxhacker/data/engine";
import { thHref } from "@/taxhacker/lib/base";

export function RedTeamView() {
  const params = useSearchParams();
  const initial = params.get("scenario") ?? "phoenix";
  const scenario = useMemo(() => price(scenarios.find((s) => s.id === initial) ?? scenarios[3]), [initial]);
  const cited = sources.filter((s) => scenario.sourceIds.includes(s.id));

  return (
    <div className="th-term">
      <header className="th-term-head">
        <div>
          <p className="th-kicker">Tax red team · agreement is not validation</p>
          <h1>{scenario.codename}</h1>
          <p>{scenario.thesis}</p>
        </div>
        <Badge variant="warning">Not validated</Badge>
      </header>
      <nav className="flex flex-wrap gap-2" aria-label="Scenario">
        {scenarios.map((s) => {
          const current = s.id === scenario.id;
          return (
            <Button
              key={s.id}
              asChild
              variant="outline"
              className={current ? "bg-primary font-semibold shadow-hard-sm hover:bg-primary" : undefined}
            >
              <Link href={thHref(`/scenarios/red-team?scenario=${s.id}`)} aria-current={current ? "page" : undefined}>
                {s.codename.replace("Project ", "")}
              </Link>
            </Button>
          );
        })}
      </nav>
      <div className="th-debate">
        <article>
          <h2>Hacker</h2>
          <p>{scenario.hacker}</p>
        </article>
        <article>
          <h2>Inspector</h2>
          <p>{scenario.inspector}</p>
        </article>
        <article>
          <h2>Quant</h2>
          <p>{scenario.quant}</p>
        </article>
      </div>
      <section className="th-card">
        <h2>Sources this round actually used</h2>
        <div className="th-feed">
          {cited.map((s) => (
            <a key={s.id} href={s.url} target="_blank" rel="noreferrer">
              <strong>{s.title}</strong>
              <span>
                Published {s.published} · {s.effective}
              </span>
            </a>
          ))}
        </div>
        <p className="th-aside">
          If a regime is not in this list, this demo does not cite it. Professional sign-off is still required.
        </p>
      </section>
    </div>
  );
}
