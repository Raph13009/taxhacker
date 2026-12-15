import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AgentStudioView } from "@/taxhacker/views/agents";

export const metadata: Metadata = { title: "Agent studio" };
export const dynamicParams = false;

const AGENTS = ["hacker", "inspector", "cfo"] as const;

export function generateStaticParams() {
  return AGENTS.map((agent) => ({ agent }));
}

export default async function AgentPage({ params }: { params: Promise<{ agent: string }> }) {
  const { agent } = await params;
  if (!AGENTS.includes(agent as (typeof AGENTS)[number])) notFound();
  return <AgentStudioView />;
}
