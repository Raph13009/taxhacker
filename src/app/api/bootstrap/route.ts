import { getBootstrap } from "@/taxhacker/data/bootstrap";
import { supabaseConfigured } from "@/lib/supabase-server";
import { loadBootstrap } from "@/lib/data/company-data";

export const dynamic = "force-dynamic";

export async function GET() {
  let body = getBootstrap();
  if (supabaseConfigured()) {
    try {
      body = await loadBootstrap();
    } catch (e) {
      console.error("[bootstrap] DB read failed, serving seed:", e);
    }
  }
  return Response.json(body, { headers: { "cache-control": "private, no-store" } });
}
