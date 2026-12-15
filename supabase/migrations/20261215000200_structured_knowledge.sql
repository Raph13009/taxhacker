-- Structured tax knowledge: schemes (dispositifs) -> atomic rules, each tied to its legal source.
-- Only SHORT, structured text is embedded (scheme summaries + rules), never raw document dumps.

drop function if exists public.match_legal_chunks(extensions.vector, int, float, text[]);
drop table if exists public.legal_chunks cascade;

-- Raw scraped documents: provenance + change detection. NOT embedded, not exposed to the API.
create table public.source_documents (
  id            uuid primary key default gen_random_uuid(),
  source_id     uuid not null references public.legal_sources(id) on delete cascade,
  external_ref  text not null,                 -- BOI identifier / LEGIARTI id
  doc_type      text not null,                 -- bofip | cgi_article | rescrit | ...
  title         text not null,
  url           text,
  published_at  date,
  content       text not null,
  content_hash  text not null,
  fetched_at    timestamptz not null default now(),
  unique (source_id, external_ref)
);

-- One row per tax scheme (CIR, CII, JEI, ...). The "card" an agent reads first.
create table public.tax_schemes (
  id            uuid primary key default gen_random_uuid(),
  slug          text unique not null,
  name          text not null,
  kind          text not null check (kind in ('credit_impot','exoneration','deduction','regime','tva','autre')),
  taxes         text[] not null default '{}',  -- IS, IR, TVA, charges_sociales, ...
  summary       text not null,                 -- 2-4 sentences, plain French
  who_qualifies text,                          -- company profile this targets
  benefit       jsonb not null default '{}',   -- {rate, ceiling, notes}
  legal_basis   text[] not null default '{}',  -- ['CGI art. 244 quater B', 'BOI-BIC-RICI-10']
  tags          text[] not null default '{}',
  status        text not null default 'in_force',
  source_hash   text,                          -- hash of inputs -> skip re-structuring if unchanged
  model         text,
  structured_at timestamptz,
  embedding     extensions.vector(384)
);

-- Atomic, retrievable facts. This is what advice gets built from.
create table public.scheme_rules (
  id                  uuid primary key default gen_random_uuid(),
  scheme_id           uuid not null references public.tax_schemes(id) on delete cascade,
  rule_type           text not null check (rule_type in
                        ('eligibility','exclusion','benefit','evidence','audit_risk','deadline','cumulation','procedure')),
  sort                int  not null default 0,
  text                text not null,           -- one self-contained statement
  legal_ref           text,                    -- 'CGI art. 244 quater B, II'
  source_document_id  uuid references public.source_documents(id) on delete set null,
  embedding           extensions.vector(384),
  unique (scheme_id, rule_type, sort)
);

create table public.pipeline_runs (
  id           uuid primary key default gen_random_uuid(),
  scheme_slug  text,
  stage        text not null,                  -- collect | structure | embed
  status       text not null,                  -- ok | skipped | error
  stats        jsonb not null default '{}',
  cost_usd     numeric(8,4) not null default 0,
  error        text,
  started_at   timestamptz not null default now(),
  finished_at  timestamptz
);

create index tax_schemes_embedding_idx on public.tax_schemes using hnsw (embedding extensions.vector_cosine_ops);
create index scheme_rules_embedding_idx on public.scheme_rules using hnsw (embedding extensions.vector_cosine_ops);
create index scheme_rules_scheme_idx on public.scheme_rules (scheme_id, rule_type);
create index tax_schemes_tags_idx on public.tax_schemes using gin (tags);

alter table public.source_documents enable row level security;
alter table public.tax_schemes      enable row level security;
alter table public.scheme_rules     enable row level security;
alter table public.pipeline_runs    enable row level security;

-- Structured knowledge is public law: readable by API roles. Writes: service_role only.
create policy "schemes readable" on public.tax_schemes for select to anon, authenticated using (true);
create policy "rules readable"   on public.scheme_rules for select to anon, authenticated using (true);
revoke all on public.source_documents, public.pipeline_runs from anon, authenticated;
revoke insert, update, delete, truncate on public.tax_schemes, public.scheme_rules from anon, authenticated;

-- Rule-level semantic search, optionally narrowed by scheme and rule type.
create or replace function public.search_scheme_rules(
  query_embedding extensions.vector(384),
  match_count     int    default 10,
  min_similarity  float  default 0.25,
  filter_slugs    text[] default null,
  filter_types    text[] default null
)
returns table (
  rule_id uuid, scheme_slug text, scheme_name text, rule_type text, text text,
  legal_ref text, source_url text, similarity float
)
language sql stable security invoker set search_path = ''
as $$
  select r.id, s.slug, s.name, r.rule_type, r.text, r.legal_ref, d.url,
         1 - (r.embedding operator(extensions.<=>) query_embedding)
  from public.scheme_rules r
  join public.tax_schemes s on s.id = r.scheme_id
  left join public.source_documents d on d.id = r.source_document_id
  where r.embedding is not null
    and (filter_slugs is null or s.slug = any(filter_slugs))
    and (filter_types is null or r.rule_type = any(filter_types))
    and 1 - (r.embedding operator(extensions.<=>) query_embedding) >= min_similarity
  order by r.embedding operator(extensions.<=>) query_embedding
  limit least(match_count, 50);
$$;

-- Which schemes are relevant to a situation? (scheme-level search)
create or replace function public.search_schemes(
  query_embedding extensions.vector(384),
  match_count     int   default 5,
  min_similarity  float default 0.25
)
returns table (slug text, name text, kind text, taxes text[], summary text, similarity float)
language sql stable security invoker set search_path = ''
as $$
  select s.slug, s.name, s.kind, s.taxes, s.summary,
         1 - (s.embedding operator(extensions.<=>) query_embedding)
  from public.tax_schemes s
  where s.embedding is not null
    and 1 - (s.embedding operator(extensions.<=>) query_embedding) >= min_similarity
  order by s.embedding operator(extensions.<=>) query_embedding
  limit least(match_count, 20);
$$;
