import { supabaseConfigured } from "@/lib/supabase-server";
import { loadLabConfig } from "@/lib/data/company-data";

export const dynamic = "force-dynamic";

/** Everything engine.ts / trio.ts hardcode (rates, books, sources, scenarios, libraries), from Supabase. */
export async function GET() {
  if (!supabaseConfigured()) return Response.json({ source: "static", error: "Supabase not configured" }, { status: 503 });
  try {
    return Response.json(await loadLabConfig(), { headers: { "cache-control": "private, no-store" } });
  } catch (e) {
    console.error("[lab/config]", e);
    return Response.json({ source: "static", error: "Database unavailable" }, { status: 503 });
  }
}
