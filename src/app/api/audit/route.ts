import { persistAudit } from "@/lib/data/company-data";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const b = (await request.json().catch(() => ({}))) as { actor?: string; action?: string; detail?: string; refs?: string[] };
  if (!b.action) return Response.json({ error: "action required" }, { status: 400 });
  const actor = ["system", "hacker", "inspector", "cfo", "user"].includes(b.actor ?? "") ? b.actor! : "user";
  await persistAudit({ actor, action: String(b.action).slice(0, 200), detail: String(b.detail ?? "").slice(0, 500), refs: (b.refs ?? []).slice(0, 20).map(String) });
  return Response.json({ ok: true });
}
