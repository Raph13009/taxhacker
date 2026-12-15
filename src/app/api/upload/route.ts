import type { DocumentRecord } from "@/taxhacker/data/types";

export const dynamic = "force-dynamic";

function summariseCsv(text: string) {
  const lines = text.split(/\r?\n/).filter(Boolean);
  const header = lines[0] || "";
  const rows = Math.max(0, lines.length - 1);
  // FEC exports are tab- or pipe-separated; French CSVs often use semicolons.
  const sep = ["\t", "|", ";", ","].reduce((best, s) => (header.split(s).length > header.split(best).length ? s : best), ",");
  const columns = header.split(sep).map((c) => c.trim());
  const isFec = ["JournalCode", "EcritureDate", "CompteNum"].every((c) => columns.includes(c));
  return `${isFec ? "FEC ledger" : "CSV"} · ${rows} rows · columns: ${columns.slice(0, 8).join(", ")}`;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    name?: string;
    size?: number;
    type?: string;
    text?: string;
    pages?: number;
  };
  const name = (body.name || "upload.bin").slice(0, 180);
  const lower = name.toLowerCase();
  const text = body.text || "";
  const blocked = /\.(exe|dll|sh|bat|cmd|msi|apk)$/i.test(lower) || text.startsWith("MZ");
  if (blocked) {
    return Response.json({ error: "This file type is not accepted. Use CSV, PDF, JSON, XML, Markdown, or text." }, { status: 400 });
  }
  let notes = `Stored in this browser session only (${Math.round((body.size || 0) / 1024)} KB).`;
  const pages = Number.isInteger(body.pages) && body.pages! > 0 ? body.pages! : undefined;
  if (/\.(csv|tsv|txt)$/.test(lower) && text.includes("\n") && /[\t|;,]/.test(text.split("\n")[0])) notes = summariseCsv(text);
  else if (lower.endsWith(".pdf")) notes = `PDF · ${pages ? `${pages} page${pages > 1 ? "s" : ""} · ` : ""}${Math.round((body.size || 0) / 1024)} KB. Text extraction comes with the back end.`;
  else if (text.trim()) notes = `First words: ${text.slice(0, 160).replace(/\s+/g, " ")}`;

  const doc: DocumentRecord = {
    id: `doc-up-${Date.now()}`,
    name,
    kind: "upload",
    source: "File upload",
    receivedAt: new Date().toISOString(),
    pages: pages ?? 1,
    status: "indexed",
    notes,
  };
  return Response.json(doc);
}
