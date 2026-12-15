-- TaxHacker backend: pgvector knowledge base + company data. RLS on everything.

create extension if not exists vector with schema extensions;

-- ───────── Public legal knowledge (scraped French state sources) ─────────
create table public.legal_sources (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,          -- e.g. 'bofip', 'legifrance', 'data-gouv'
  name        text not null,
  base_url    text,
  created_at  timestamptz not null default now()
);

create table public.legal_chunks (
  id            uuid primary key default gen_random_uuid(),
  source_id     uuid not null references public.legal_sources(id) on delete cascade,
  external_ref  text not null,               -- stable id from the scraper (BOI ref, article id...)
  chunk_index   int  not null default 0,
  title         text not null,
  jurisdiction  text not null default 'FR',
  year          text,
  source_url    text,
  tags          text[] not null default '{}',
  content       text not null,
  content_hash  text not null,               -- skip re-embedding unchanged chunks
  embedding     extensions.vector(1536),     -- OpenAI text-embedding-3-small
  scraped_at    timestamptz not null default now(),
  unique (source_id, external_ref, chunk_index)
);

create index legal_chunks_embedding_idx
  on public.legal_chunks using hnsw (embedding extensions.vector_cosine_ops);
create index legal_chunks_tags_idx on public.legal_chunks using gin (tags);

-- ───────── Company data (private, server-side only) ─────────
create table public.companies (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  siren       text unique,
  legal_form  text,
  sector      text,
  employees   int,
  regime      text,
  jei_until   date,
  profile     jsonb not null default '{}',
  created_at  timestamptz not null default now()
);

create table public.ledger_entries (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id) on delete cascade,
  period      date not null,
  account     text,
  label       text,
  amount_eur  numeric(14,2) not null,
  category    text,                          -- revenue | opex | payroll | vat ...
  meta        jsonb not null default '{}'
);
create index ledger_entries_company_period_idx on public.ledger_entries (company_id, period);

create table public.company_documents (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id) on delete cascade,
  name        text not null,
  kind        text not null,
  status      text not null default 'indexed',
  notes       text,
  created_at  timestamptz not null default now()
);

create table public.agent_runs (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id) on delete cascade,
  agent       text not null check (agent in ('hacker','inspector','cfo')),
  mode        text not null,
  headline    text,
  findings    jsonb not null default '[]',
  created_at  timestamptz not null default now()
);

-- ───────── Row Level Security ─────────
alter table public.legal_sources     enable row level security;
alter table public.legal_chunks      enable row level security;
alter table public.companies         enable row level security;
alter table public.ledger_entries    enable row level security;
alter table public.company_documents enable row level security;
alter table public.agent_runs        enable row level security;

-- Legal data is public law: readable by anon/authenticated. Writes: service_role only (bypasses RLS).
create policy "legal_sources readable" on public.legal_sources
  for select to anon, authenticated using (true);
create policy "legal_chunks readable" on public.legal_chunks
  for select to anon, authenticated using (true);

-- Company tables: NO policies on purpose → anon/authenticated get nothing.
-- Only server routes using the secret (service_role) key can touch them.
-- Replace with per-user policies when auth is added.

-- Belt and braces: strip default grants from the API roles on private tables.
revoke all on public.companies, public.ledger_entries,
              public.company_documents, public.agent_runs
  from anon, authenticated;
revoke insert, update, delete, truncate on public.legal_sources, public.legal_chunks
  from anon, authenticated;

-- ───────── Similarity search ─────────
create or replace function public.match_legal_chunks(
  query_embedding extensions.vector(1536),
  match_count     int   default 8,
  min_similarity  float default 0.2,
  filter_tags     text[] default null
)
returns table (
  id uuid, title text, content text, source_url text,
  jurisdiction text, year text, tags text[], similarity float
)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.id, c.title, c.content, c.source_url, c.jurisdiction, c.year, c.tags,
         1 - (c.embedding operator(extensions.<=>) query_embedding) as similarity
  from public.legal_chunks c
  where c.embedding is not null
    and (filter_tags is null or c.tags && filter_tags)
    and 1 - (c.embedding operator(extensions.<=>) query_embedding) >= min_similarity
  order by c.embedding operator(extensions.<=>) query_embedding
  limit least(match_count, 50);
$$;
