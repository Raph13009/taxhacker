// Tax knowledge pipeline: Apify (collect) -> Claude (structure into rules) -> gte-small (embed) -> Supabase.
//   node --env-file=.env.local pipeline/run.mjs [--only cir,jei] [--stage collect|structure|all] [--force] [--budget 2]
import { readFileSync } from "node:fs";
import { apifyRun, apifyUsage, claudeJson, embedAll, env, sb, sha } from "./lib.mjs";

const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const only = opt("only", "")?.split(",").filter(Boolean);
const stage = opt("stage", "all");
const budget = Number(opt("budget", "2"));
const MODEL = process.env.PIPELINE_MODEL || "claude-sonnet-5-5";
const PROMPT_VERSION = "v1";

const catalog = JSON.parse(readFileSync(new URL("./schemes.json", import.meta.url), "utf8")).filter((s) => !only.length || only.includes(s.slug));
const db = sb();
const startUsage = await apifyUsage();
const spent = async () => (await apifyUsage()) - startUsage;
const log = (slug, msg) => console.log(`[${slug}] ${msg}`);
const record = (row) => db.from("pipeline_runs").insert({ ...row, finished_at: new Date().toISOString() });

async function source(slug, name, baseUrl) {
  const { data, error } = await db.from("legal_sources").upsert({ slug, name, base_url: baseUrl }, { onConflict: "slug" }).select("id").single();
  if (error) throw error;
  return data.id;
}

// ── 1. COLLECT ───────────────────────────────────────────────────────────────
async function collect(s) {
  const bofipId = await source("bofip", "BOFiP-Impôts (DGFiP)", "https://bofip.impots.gouv.fr");
  const cgiId = await source("legifrance-cgi", "Légifrance – Code général des impôts", "https://www.legifrance.gouv.fr");
  const docs = [];
  for (const q of s.bofip ?? []) {
    const items = await apifyRun("crispish_guava~bofip-doctrine", {
      maxItems: q.maxItems ?? 5, query: q.query, series: q.series ?? [], ...(q.division ? { division: q.division } : {}),
      includeActualites: false, redactPersonalData: true,
    });
    for (const x of items) {
      const content = x.texte || [x.question, x.reponse].filter(Boolean).join("\n\n");
      if (content?.length > 200)
        docs.push({ source_id: bofipId, external_ref: x.identifiant, doc_type: x.documentKind === "rescrit" ? "rescrit" : "bofip", title: x.titre, url: x.url, published_at: x.datePublication || null, content });
    }
  }
  if (s.cgi) {
    const items = await apifyRun("yck69~french-law", {
      mode: "search", codes: ["code_general_des_impots"], keywords: s.cgi.keywords, searchIn: "text", rowPer: "article", includeEmbeddings: false, maxResults: s.cgi.maxResults ?? 3,
    });
    for (const x of items)
      if (x.status === "VIGUEUR" && x.text)
        docs.push({ source_id: cgiId, external_ref: x.id, doc_type: "cgi_article", title: `CGI art. ${x.articleNumber}`, url: x.url, published_at: x.inForceFrom || null, content: x.text });
  }
  const rows = docs.map((d) => ({ ...d, content_hash: sha(d.content) }));
  const { data: saved, error } = await db.from("source_documents").upsert(rows, { onConflict: "source_id,external_ref" }).select("id");
  if (error) throw error;
  await db.from("scheme_documents").upsert(saved.map((d) => ({ scheme_slug: s.slug, document_id: d.id })));
  log(s.slug, `collected ${saved.length} documents`);
  return saved.length;
}

// ── 2. STRUCTURE + 3. EMBED ──────────────────────────────────────────────────
const SYSTEM = `Tu es un analyste fiscal français. À partir UNIQUEMENT des documents fournis (BOFiP, Code général des impôts), tu construis la fiche structurée d'un dispositif fiscal destinée à alimenter des conseils d'optimisation fiscale légale pour des PME.
Règles strictes:
- N'invente rien: chaque règle doit être directement appuyée par un document fourni. Si une information manque, ne la mets pas.
- Chaque règle est une affirmation autonome, précise et compréhensible seule, en français, 280 caractères maximum, avec chiffres, taux et seuils exacts quand ils figurent dans la source.
- "doc_ref" est l'identifiant exact (ref) du document qui appuie la règle. "legal_ref" est la référence juridique précise (ex: "CGI art. 244 quater B, II").
- Types de règles: eligibility (conditions pour en bénéficier), exclusion (cas exclus), benefit (taux, plafonds, montants), evidence (justificatifs et documents à conserver), audit_risk (points qui déclenchent redressement ou contestation), deadline (délais, dates), cumulation (cumul ou incompatibilité avec d'autres dispositifs), procedure (formalités, formulaires, rescrit).
- Vise 15 à 30 règles au total, en couvrant tous les types pour lesquels la source apporte de l'information. Pas de doublons.
- Ne recommande jamais de dissimulation, de fausses pièces ou de montage artificiel.
Réponds avec UNIQUEMENT un objet JSON:
{"summary": "2 à 4 phrases", "who_qualifies": "profil d'entreprise visé", "benefit": {"rate": "...", "ceiling": "...", "notes": "..."}, "legal_basis": ["..."], "tags": ["..."], "rules": [{"rule_type": "...", "text": "...", "legal_ref": "...", "doc_ref": "..."}]}`;

const RULE_TYPES = ["eligibility", "exclusion", "benefit", "evidence", "audit_risk", "deadline", "cumulation", "procedure"];

async function structure(s) {
  const { data: links } = await db.from("scheme_documents").select("document_id").eq("scheme_slug", s.slug);
  const { data: docs } = await db.from("source_documents").select("id,external_ref,title,url,doc_type,content,content_hash").in("id", (links ?? []).map((l) => l.document_id));
  if (!docs?.length) { log(s.slug, "no documents, skipping"); return; }

  const inputHash = sha(PROMPT_VERSION + MODEL + JSON.stringify([s.brief, s.name]) + docs.map((d) => d.content_hash).sort().join());
  const { data: existing } = await db.from("tax_schemes").select("source_hash").eq("slug", s.slug).maybeSingle();
  if (existing?.source_hash === inputHash && !flag("force")) { log(s.slug, "unchanged, skipping"); await record({ scheme_slug: s.slug, stage: "structure", status: "skipped" }); return; }

  const perDoc = docs.length > 6 ? 7000 : 9000;
  const corpus = docs.map((d) => `### ref: ${d.external_ref}\ntitre: ${d.title}\n${d.content.slice(0, perDoc)}`).join("\n\n");
  const { data: out, usage } = await claudeJson(SYSTEM, `Dispositif: ${s.name}\nObjectif: ${s.brief}\n\nDOCUMENTS:\n${corpus}`, MODEL);

  const byRef = new Map(docs.map((d) => [d.external_ref, d.id]));
  const rules = (out.rules ?? [])
    .filter((r) => RULE_TYPES.includes(r.rule_type) && typeof r.text === "string" && r.text.length > 20)
    .map((r) => ({ ...r, text: r.text.slice(0, 400) }));
  if (rules.length < 3) throw new Error(`only ${rules.length} valid rules returned`);

  const schemeText = `${s.name}. ${out.summary} ${out.who_qualifies ?? ""}`;
  const vecs = await embedAll([schemeText, ...rules.map((r) => `${s.name} — ${r.rule_type}: ${r.text}`)]);

  const { data: scheme, error } = await db.from("tax_schemes").upsert({
    slug: s.slug, name: s.name, kind: s.kind, taxes: s.taxes, summary: out.summary, who_qualifies: out.who_qualifies ?? null,
    benefit: out.benefit ?? {}, legal_basis: out.legal_basis ?? [], tags: out.tags ?? [], source_hash: inputHash, model: MODEL,
    structured_at: new Date().toISOString(), embedding: JSON.stringify(vecs[0]),
  }, { onConflict: "slug" }).select("id").single();
  if (error) throw error;

  await db.from("scheme_rules").delete().eq("scheme_id", scheme.id);
  const counters = {};
  const { error: re } = await db.from("scheme_rules").insert(rules.map((r, i) => {
    const sort = (counters[r.rule_type] = (counters[r.rule_type] ?? -1) + 1);
    return { scheme_id: scheme.id, rule_type: r.rule_type, sort, text: r.text, legal_ref: r.legal_ref ?? null, source_document_id: byRef.get(r.doc_ref) ?? null, embedding: JSON.stringify(vecs[i + 1]) };
  }));
  if (re) throw re;
  log(s.slug, `structured: ${rules.length} rules (${Object.entries(counters).map(([k, v]) => `${k}:${v + 1}`).join(" ")}) · tokens in/out ${usage.input_tokens}/${usage.output_tokens}`);
  await record({ scheme_slug: s.slug, stage: "structure", status: "ok", stats: { rules: rules.length, docs: docs.length, usage } });
}

// ── Orchestration ────────────────────────────────────────────────────────────
for (const s of catalog) {
  try {
    if (stage !== "structure") {
      if ((await spent()) >= budget) { console.log(`Apify budget $${budget} reached, stopping collection`); break; }
      const n = await collect(s);
      await record({ scheme_slug: s.slug, stage: "collect", status: "ok", stats: { documents: n } });
    }
    if (stage !== "collect") await structure(s);
  } catch (e) {
    console.error(`[${s.slug}] ERROR: ${e.message}`);
    await record({ scheme_slug: s.slug, stage: stage, status: "error", error: String(e.message).slice(0, 500) });
  }
}
console.log(`Apify spent this run: $${(await spent()).toFixed(3)}`);
