import type { Metadata } from "next";
import { StrategyView } from "@/taxhacker/views/strategy";

export const metadata: Metadata = { title: "Scenarios" };

export default function StrategyPage() {
  return <StrategyView />;
}
