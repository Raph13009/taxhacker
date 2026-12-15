import type { Metadata } from "next";
import { Suspense } from "react";
import { RedTeamView } from "@/taxhacker/views/redteam";

export const metadata: Metadata = { title: "Red team" };

export default function RedTeamPage() {
  return (
    <Suspense fallback={<p className="th-wait">Opening the debate…</p>}>
      <RedTeamView />
    </Suspense>
  );
}
