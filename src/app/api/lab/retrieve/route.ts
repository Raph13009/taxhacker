import { matchLegislation, retrievalQuery, type Intensity } from "@/taxhacker/data/retrieval";
import { embed, getSupabaseAdmin, supabaseConfigured } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

const LEVELS = new Set<Intensity>(["conservative", "aggressive", "frontier"]);

type Hit = {
  rule_id: string; scheme_slug: string; scheme_name: string; rule_type: string; text: string;
  legal_ref: string | null; source_url: string | null; source_title: string | null; published_at: string | null; similarity: number;
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { intensity?: string; query?: string };
  const intensity: Intensity = LEVELS.has(body.intensity as Intensity) ? (body.intensity as Intensity) : "conservative";
  const query = (body.query || retrievalQuery(intensity)).slice(0, 500);

  if (supabaseConfigured()) {
    try {
      const [vec] = await embed([query]);
      const { data, error } = await getSupabaseAdmin().rpc("search_scheme_rules", { query_embedding: vec, match_count: 8, min_similarity: 0.3 });
      if (error) throw error;
      if ((data as Hit[]).length) {
        return Response.json({
          index: "pgvector",
          query,
          hits: (data as Hit[]).map((h) => ({
            id: h.rule_id,
            title: h.source_title || `${h.scheme_name} — ${h.legal_ref ?? h.rule_type}`,
            url: h.source_url,
            published: h.published_at,
            effective: h.legal_ref,
            note: h.text,
            score: Number(h.similarity.toFixed(2)),
            method: "pgvector",
            scheme: h.scheme_slug,
            ruleType: h.rule_type,
          })),
        });
      }
    } catch (e) {
      console.error("[lab/retrieve] falling back to lexical:", e);
    }
  }

  return Response.json({
    index: "lexical-stand-in",
    query,
    hits: matchLegislation(intensity).map((hit) => ({
      id: hit.source.id, title: hit.source.title, url: hit.source.url, published: hit.source.published, effective: hit.source.effective,
      note: hit.source.note, score: hit.score, method: hit.method,
    })),
  });
}
