import "server-only";
import { embed, getSupabaseAdmin, supabaseConfigured } from "./supabase-server";
import type { AgentFinding, AgentId } from "@/taxhacker/data/types";

export type GroundingRule = {
  id: string;
  scheme: string;
  type: string;
  text: string;
  legalRef: string | null;
  url: string | null;
};

// Which kinds of rules each agent needs to do its job.
const TYPES_BY_AGENT: Record<AgentId, string[] | null> = {
  hacker: ["eligibility", "benefit", "cumulation", "exclusion"],
  inspector: ["evidence", "audit_risk", "exclusion", "eligibility"],
  cfo: ["benefit", "deadline", "procedure", "cumulation"],
};

/** For each finding, fetch the most relevant structured tax rules from pgvector. */
export async function groundFindings(agent: AgentId, findings: AgentFinding[]): Promise<Record<string, GroundingRule[]>> {
  if (!supabaseConfigured() || findings.length === 0) return {};
  const db = getSupabaseAdmin();
  const vecs = await embed(findings.map((f) => `${f.title}. ${f.summary} ${f.legalBasis}`.slice(0, 1500)));
  const out: Record<string, GroundingRule[]> = {};
  await Promise.all(
    findings.map(async (f, i) => {
      const { data, error } = await db.rpc("search_scheme_rules", {
        query_embedding: vecs[i],
        match_count: 6,
        min_similarity: 0.35,
        filter_types: TYPES_BY_AGENT[agent],
      });
      if (error || !data?.length) return;
      out[f.id] = (data as { rule_id: string; scheme_slug: string; rule_type: string; text: string; legal_ref: string | null; source_url: string | null }[]).map((r) => ({
        id: r.rule_id, scheme: r.scheme_slug, type: r.rule_type, text: r.text, legalRef: r.legal_ref, url: r.source_url,
      }));
    }),
  );
  return out;
}
