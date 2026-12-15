// SERVER ONLY. Uses the secret key (bypasses RLS). Never import from a client component.
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function supabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
}

export function getSupabaseAdmin(): SupabaseClient {
  if (!supabaseConfigured()) throw new Error("Supabase env vars missing");
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/** Embed texts with gte-small via the `embed` Edge Function (384 dims). */
export async function embed(inputs: string[]): Promise<number[][]> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/embed`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-embed-secret": process.env.EMBED_SECRET || "" },
    body: JSON.stringify({ inputs }),
  });
  if (!res.ok) throw new Error(`embed failed: ${res.status}`);
  return ((await res.json()) as { embeddings: number[][] }).embeddings;
}
