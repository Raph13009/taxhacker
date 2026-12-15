import { sources, type Source } from "./engine";

export type Intensity = "conservative" | "aggressive" | "frontier";

export type RetrievalHit = {
  source: Source;
  score: number;
  method: "lexical-stand-in";
};

const QUERIES: Record<Intensity, string> = {
  conservative: "research credit software uncertainty timesheets Frascati personnel",
  aggressive: "licence software nexus election article rate separated income",
  frontier: "substance employment licence research empty arrangement withholding",
};

function tokens(text: string) {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 3);
}

/** Overlap score. The pgvector swap is cosine distance on legislation_chunks.embedding. */
export function matchLegislation(intensity: Intensity): RetrievalHit[] {
  const query = new Set(tokens(QUERIES[intensity]));
  return sources
    .map((source) => {
      const bag = tokens(`${source.title} ${source.note}`);
      const hits = bag.filter((word) => query.has(word)).length;
      const score = query.size === 0 ? 0 : hits / query.size;
      return { source, score: Number(score.toFixed(2)), method: "lexical-stand-in" as const };
    })
    .sort((a, b) => b.score - a.score);
}

export function retrievalQuery(intensity: Intensity) {
  return QUERIES[intensity];
}
