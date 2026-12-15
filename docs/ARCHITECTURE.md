# TaxHacker back-end architecture

Principle: **the front never talks to Supabase.** Next route handlers are the only door (BFF). They use the
secret key server-side, so no private data or key ever reaches the browser, and every response keeps the shape
the front already expects. If Supabase is down or unconfigured, each route falls back to the seed / mock.

```
 Apify ──► pipeline/run.mjs ──► Claude (structure) ──► gte-small (embed) ──┐
 (BOFiP, Légifrance)                                                       ▼
                                   ┌──────────── Supabase (Postgres + pgvector, RLS on everything) ───────────┐
 front (Raph) ◄── /api/* ◄──────── │ KNOWLEDGE   legal_sources · source_documents · tax_schemes · scheme_rules │
   views/store                     │ PARAMETERS  tax_parameters (kind = law | assumption, with legal_ref)       │
                                   │ COMPANY     companies · company_books · monthly_financials · opportunities │
                                   │             company_documents · connectors · automations · audit_events    │
                                   │             agent_runs · company_state (kpis, settings, brief, scan)       │
                                   │ LAB         lab_sources · scenarios · lab_library                          │
                                   └─────────────────────────────────────────────────────────────────────────┘
```

## Planes and who may read them
| Plane | Tables | anon/authenticated | server (secret key) |
| --- | --- | --- | --- |
| Knowledge (public law) | `tax_schemes`, `scheme_rules`, `legal_sources` | read | read/write |
| Parameters | `tax_parameters` | read | read/write |
| Company (private) | everything else | **nothing** (no policies) | read/write |

Embeddings exist only on `tax_schemes.embedding` and `scheme_rules.embedding` (384-dim, gte-small, HNSW cosine).
Raw scraped text lives in `source_documents` and is never embedded or exposed.

## What feeds each front view
| Front view | Today (hardcoded) | Endpoint that now provides it |
| --- | --- | --- |
| Overview, Frontier, Agents, Audit, Marketplace, Automations, Settings | `seed.ts` | `GET /api/bootstrap` (store merges it when `capabilities.persistence === "supabase"`) |
| Intel, Strategy, Redteam, Structure | `engine.ts` (sources, scenarios, rates, brief) | `GET /api/lab/config` |
| Lab (levers, evidence, cases, books) | `trio.ts` | `GET /api/lab/config` → `libraries`, `books`, `parameters` |
| Intel retrieval | lexical stand-in | `POST /api/lab/retrieve` (pgvector, same response shape + `scheme`, `ruleType`) |
| Knowledge explorer | `knowledge.ts` | `POST /api/knowledge/query` (rule-level pgvector) |
| Agents (Hacker / Inspector / CFO) | mock | `POST /api/agents/run` (retrieves rules per finding, Claude tool call, persisted) |
| Upload | in-memory | `POST /api/upload` (persists to `company_documents` + audit) |
| Audit trail | local array | `POST /api/audit` (+ every route appends server-side) |

`/api/lab/config` is verified against the front's own modules by `npm run test:parity`
(rates, books, 7 sources, the 4 scenarios and their prices, all libraries). Scenario formulas are stored as named
models (`scenarios.pricing`) and evaluated server-side in `src/lib/data/pricing.ts`.

## Swapping the lab onto the API (for the front, when ready)
Each view currently imports constants. Replace the import with one fetch of `/api/lab/config` (it returns the same
field names: `sources`, `scenarios[].graph|hacker|inspector|quant`, `libraries.*`, `rates`, `books`) and keep the
interactive maths (sliders, `priceLaw`, `priceHacker`) client-side, feeding it `rates` and `parameters` instead of
literals. Parameters flagged `kind: "assumption"` are product assumptions, not law, and the UI should say so.

## Pipeline (automatic knowledge refresh)
`npm run pipeline [-- --only cir,jei --stage collect|structure --force --budget 2]`
1. **collect** — Apify actors (`bofip-doctrine`, `french-law`) per scheme in `pipeline/schemes.json` → `source_documents` (hash-deduplicated).
2. **structure** — Claude turns the documents into one scheme card + 15–30 atomic typed rules, each with `legal_ref` and its source document. Skipped if inputs are unchanged.
3. **embed** — summary and rules only, via the `embed` Edge Function.
Every step is logged in `pipeline_runs`. Add a dispositif = add an entry to `schemes.json`.

## Secrets
`.env.local` only (git-ignored): `SUPABASE_SECRET_KEY` and `EMBED_SECRET` are server-only; nothing secret has a
`NEXT_PUBLIC_` prefix. The `embed` function rejects calls without `x-embed-secret`.

## Known limits
- `gte-small` is English-centric; the corpus is French. Short English queries (the lab's) retrieve loosely.
  Next step: multilingual embeddings, or an English gloss per rule embedded alongside.
- Single demo company (`companies.is_demo`). Multi-tenant needs auth + per-company policies on the Company plane.
- Rules are model summaries of the sources: they cite their source but are not legal advice.
