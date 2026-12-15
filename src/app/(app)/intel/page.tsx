import type { Metadata } from "next";
import { IntelView } from "@/taxhacker/views/intel";

export const metadata: Metadata = { title: "Intelligence" };

export default function IntelPage() {
  return <IntelView />;
}
