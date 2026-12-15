import type { Metadata } from "next";
import { IntelView } from "@/taxhacker/views/intel";

export const metadata: Metadata = { title: "Law sources" };

export default function IntelPage() {
  return <IntelView />;
}
