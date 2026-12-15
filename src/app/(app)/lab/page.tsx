import type { Metadata } from "next";
import { LabView } from "@/taxhacker/views/lab";

export const metadata: Metadata = { title: "Architecture lab" };

export default function LabPage() {
  return <LabView />;
}
