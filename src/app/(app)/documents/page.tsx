import type { Metadata } from "next";
import { MarketplaceView } from "@/taxhacker/views/marketplace";

export const metadata: Metadata = { title: "Documents" };

export default function MarketplacePage() {
  return <MarketplaceView />;
}
