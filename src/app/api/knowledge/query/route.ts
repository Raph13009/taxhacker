import { knowledge, searchKnowledge } from "@/taxhacker/data/knowledge";
import { embed, getSupabaseAdmin, supabaseConfigured } from "@/lib/supabase-server";
import type { KnowledgeChunk } from "@/taxhacker/data/types";

export const dynamic = "force-dynamic";

type RuleHit = {
  rule_id: string; scheme_slug: string; scheme_name: string; rule_type: string;
  text: string; legal_ref: string | null; source_url: string | null; similarity: number;
};

const TYPE_LABEL: Record<string, string> = {
  eligibility: "Eligibility", exclusion: "Exclusion", benefit: "Benefit", evidence: "Evidence",
  audit_risk: "Audit risk", deadline: "Deadline", cumulation: "Cumulation", procedure: "Procedure",
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { query?: string; schemes?: string[]; types?: string[] };
  const query = (body.query || "").trim().slice(0, 500);

  if (query && supabaseConfigured()) {
    try {
      const [vec] = await embed([query]);
      const db = getSupabaseAdmin();
      const [rules, schemes] = await Promise.all([
        db.rpc("search_scheme_rules", {
          query_embedding: vec, match_count: 8, min_similarity: 0.3,
          filter_slugs: body.schemes?.length ? body.schemes : null,
          filter_types: body.types?.length ? body.types : null,
        }),
        db.rpc("search_schemes", { query_embedding: vec, match_count: 3, min_similarity: 0.3 }),
      ]);
      if (rules.error) throw rules.error;
      const hits = rules.data as RuleHit[];
      if (hits.length > 0) {
        return Response.json({
          mode: "pgvector",
          query,
          schemes: schemes.data ?? [],
          hits: hits.map((h) => ({
            chunk: {
              id: h.rule_id,
              title: `${h.scheme_name} · ${TYPE_LABEL[h.rule_type] ?? h.rule_type}`,
              jurisdiction: "FR",
              year: "",
              source: h.legal_ref ?? "French tax law",
              sourceUrl: h.source_url ?? "",
              tags: [h.scheme_slug, h.rule_type],
              excerpt: h.text,
              body: h.text,
            } satisfies KnowledgeChunk,
            score: Number(h.similarity.toFixed(2)),
          })),
        });
      }
    } catch {
      /* fall through to mock */
    }
  }

  const hits = searchKnowledge(query, knowledge);
  return Response.json({
    mode: "mock-rag",
    query,
    hits: hits.map((h) => ({ chunk: h.chunk, score: Number(h.score.toFixed(2)) })),
  });
}
