import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const env = (k) => {
  const v = process.env[k];
  if (!v) throw new Error(`Missing env var ${k}`);
  return v;
};
export const sha = (s) => createHash("sha256").update(s).digest("hex");
export const sb = () =>
  createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), { auth: { persistSession: false } });

// ── Apify ────────────────────────────────────────────────────────────────────
export async function apifyUsage() {
  const r = await fetch("https://api.apify.com/v2/users/me/limits", { headers: { Authorization: `Bearer ${env("APIFY_TOKEN")}` } });
  return (await r.json()).data.current.monthlyUsageUsd;
}
export async function apifyRun(actor, input, maxCostUsd = 0.5) {
  const r = await fetch(
    `https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?maxTotalChargeUsd=${maxCostUsd}`,
    { method: "POST", headers: { Authorization: `Bearer ${env("APIFY_TOKEN")}`, "content-type": "application/json" }, body: JSON.stringify(input) },
  );
  const j = await r.json().catch(() => null);
  if (!r.ok || !Array.isArray(j)) throw new Error(`Apify ${actor}: ${r.status} ${JSON.stringify(j).slice(0, 200)}`);
  return j;
}

// ── Claude ───────────────────────────────────────────────────────────────────
export async function claudeJson(system, user, model) {
  for (let attempt = 0; attempt < 2; attempt++) {
    // Streamed: long generations would otherwise hit the HTTP headers timeout.
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": env("ANTHROPIC_API_KEY"), "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 8000, stream: true, system, messages: [{ role: "user", content: user }] }),
    });
    if (!r.ok) throw new Error(`Claude: ${r.status} ${(await r.text()).slice(0, 200)}`);
    let text = "", buf = "";
    const usage = { input_tokens: 0, output_tokens: 0 };
    const dec = new TextDecoder();
    for await (const chunk of r.body) {
      buf += dec.decode(chunk, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop();
      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        try {
          const ev = JSON.parse(line.slice(6));
          if (ev.type === "content_block_delta" && ev.delta?.text) text += ev.delta.text;
          if (ev.type === "message_start") usage.input_tokens = ev.message?.usage?.input_tokens ?? 0;
          if (ev.type === "message_delta") usage.output_tokens = ev.usage?.output_tokens ?? usage.output_tokens;
          if (ev.type === "error") throw new Error(`Claude stream: ${JSON.stringify(ev.error)}`);
        } catch (e) { if (String(e.message).startsWith("Claude stream")) throw e; }
      }
    }
    try {
      return { data: JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)), usage };
    } catch { /* retry once */ }
  }
  throw new Error("Claude returned invalid JSON twice");
}

// ── Embeddings (gte-small via Edge Function, split on resource errors) ──────
export async function embed(inputs) {
  if (!inputs.length) return [];
  const r = await fetch(`${env("NEXT_PUBLIC_SUPABASE_URL")}/functions/v1/embed`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-embed-secret": env("EMBED_SECRET") },
    body: JSON.stringify({ inputs }),
  });
  if (!r.ok) {
    if (inputs.length > 1) {
      const h = Math.ceil(inputs.length / 2);
      return [...(await embed(inputs.slice(0, h))), ...(await embed(inputs.slice(h)))];
    }
    throw new Error(`embed ${r.status}`);
  }
  return (await r.json()).embeddings;
}
export async function embedAll(texts, batch = 8) {
  const out = [];
  for (let i = 0; i < texts.length; i += batch) out.push(...(await embed(texts.slice(i, i + batch))));
  return out;
}
