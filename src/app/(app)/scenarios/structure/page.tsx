import type { Metadata } from "next";
import { StructureView } from "@/taxhacker/views/structure";

export const metadata: Metadata = { title: "Structure" };

export default function StructurePage() {
  return <StructureView />;
}
