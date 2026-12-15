import { matchLegislation, type Intensity } from "@/taxhacker/data/retrieval";

export const dynamic = "force-dynamic";

const LEVELS = new Set<Intensity>(["conservative", "aggressive", "frontier"]);

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { intensity?: string };
  const intensity: Intensity = LEVELS.has(body.intensity as Intensity) ? (body.intensity as Intensity) : "conservative";
  return Response.json({
    index: "lexical-stand-in",
    next: "ORDER BY embedding <=> $query on legislation_chunks, then a model may only paraphrase those rows.",
    hits: matchLegislation(intensity).map((hit) => ({
      id: hit.source.id,
      title: hit.source.title,
      url: hit.source.url,
      published: hit.source.published,
      effective: hit.source.effective,
      note: hit.source.note,
      score: hit.score,
      method: hit.method,
    })),
  });
}
