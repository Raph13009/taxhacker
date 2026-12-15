// Edge Function: text -> gte-small embeddings (384 dims). No external API, no cost.
// Auth: shared secret in the `x-embed-secret` header (set with `supabase secrets set EMBED_SECRET=...`).
declare const Supabase: { ai: { Session: new (m: string) => { run: (t: string, o: object) => Promise<number[]> } } };

const session = new Supabase.ai.Session("gte-small");
const SECRET = Deno.env.get("EMBED_SECRET");

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!SECRET || req.headers.get("x-embed-secret") !== SECRET) {
    return new Response("Unauthorized", { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as { inputs?: unknown };
  const inputs = Array.isArray(body.inputs) ? body.inputs : [];
  if (inputs.length === 0 || inputs.length > 32 || inputs.some((t) => typeof t !== "string" || t.length > 8000)) {
    return new Response(JSON.stringify({ error: "inputs: 1-32 strings, max 8000 chars each" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }
  const embeddings = [];
  for (const t of inputs as string[]) {
    embeddings.push(await session.run(t, { mean_pool: true, normalize: true }));
  }
  return new Response(JSON.stringify({ embeddings }), { headers: { "content-type": "application/json" } });
});
