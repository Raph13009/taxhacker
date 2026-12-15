import type { Metadata } from "next";
import { OverviewView } from "@/taxhacker/views/overview";

export const metadata: Metadata = { title: "Terminal" };

export default function TaxHackerOverviewPage() {
  return <OverviewView />;
}
