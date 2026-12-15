-- Company plane (private), parameter plane (law + assumptions), lab plane (scenarios & libraries).
-- Everything here is reachable ONLY through server routes using the secret key (no anon policies),
-- except tax_parameters which is public law.

-- ───────── Company plane ─────────
alter table public.companies
  add column if not exists vat text, add column if not exists hq text, add column if not exists fy text,
  add column if not exists fy_close text, add column if not exists currency text default 'EUR',
  add column if not exists timezone text default 'Europe/Paris', add column if not exists contact jsonb not null default '{}',
  add column if not exists dossier jsonb not null default '{}', add column if not exists is_demo boolean not null default false;

create table public.company_books (
  company_id        uuid not null references public.companies(id) on delete cascade,
  fiscal_year       text not null,
  revenue           numeric(14,2) not null,
  profit_before_tax numeric(14,2) not null,
  rd_payroll        numeric(14,2),
  experimental_share numeric(5,4),
  ip_net_income     numeric(14,2),
  nexus             numeric(5,4),
  extra             jsonb not null default '{}',
  primary key (company_id, fiscal_year)
);

create table public.monthly_financials (
  company_id uuid not null references public.companies(id) on delete cascade,
  month      text not null,
  revenue    numeric(14,2) not null, opex numeric(14,2) not null,
  payroll    numeric(14,2) not null, vat_net numeric(14,2) not null,
  primary key (company_id, month)
);

create table public.opportunities (
  company_id uuid not null references public.companies(id) on delete cascade,
  ref text not null, title text not null, agent text not null check (agent in ('hacker','inspector','cfo')),
  impact_eur numeric(14,2) not null, cash_year text, confidence numeric(4,3) not null,
  risk text not null check (risk in ('low','medium','high')),
  status text not null, legal_basis text, summary text,
  scheme_slug text,                         -- link to the knowledge plane
  frontier_x numeric, frontier_y numeric,
  primary key (company_id, ref)
);

alter table public.company_documents
  add column if not exists ref text, add column if not exists source text,
  add column if not exists pages int, add column if not exists received_at timestamptz;
create unique index if not exists company_documents_ref_idx on public.company_documents (company_id, ref);

create table public.connectors (
  company_id uuid not null references public.companies(id) on delete cascade,
  ref text not null, name text not null, category text, status text not null,
  last_sync timestamptz, description text, primary key (company_id, ref)
);
create table public.automations (
  company_id uuid not null references public.companies(id) on delete cascade,
  ref text not null, name text not null, description text, cadence text, timezone text,
  next_run timestamptz, enabled boolean not null default true, last_result text,
  primary key (company_id, ref)
);
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  at timestamptz not null default now(), actor text not null, action text not null,
  detail text, refs jsonb not null default '[]'
);
create index audit_events_company_at_idx on public.audit_events (company_id, at desc);

-- Small keyed blobs: settings, kpis, weekly_brief, scan_script
create table public.company_state (
  company_id uuid not null references public.companies(id) on delete cascade,
  key text not null, value jsonb not null, updated_at timestamptz not null default now(),
  primary key (company_id, key)
);

alter table public.agent_runs
  add column if not exists duration_ms int, add column if not exists grounded boolean not null default false,
  add column if not exists sources jsonb not null default '[]', add column if not exists memo text;
create index if not exists agent_runs_company_agent_idx on public.agent_runs (company_id, agent, created_at desc);

-- ───────── Parameter plane ─────────
create table public.tax_parameters (
  key         text primary key,
  value       numeric not null,
  unit        text not null,                 -- ratio | eur
  kind        text not null check (kind in ('law','assumption')),
  label       text not null,
  legal_ref   text,
  scheme_slug text,
  source_url  text,
  valid_from  date
);

-- ───────── Lab plane ─────────
create table public.lab_sources (          -- curated, human-vetted sources shown in Intel/Strategy
  id text primary key, title text not null, published text, effective text,
  url text not null, note text, scheme_slug text
);
create table public.scenarios (
  company_id uuid not null references public.companies(id) on delete cascade,
  id text not null, sort int not null default 0, codename text not null, mode text not null, mode_label text,
  thesis text, substance text, uncertainty text, validated boolean not null default false,
  min_complexity text not null, min_budget numeric not null, needs_eu boolean not null default false,
  cost numeric not null, annual_admin numeric not null default 0, source_ids text[] not null default '{}',
  pricing jsonb not null,                    -- {"upper":"<model>","surviving":"<model>"}
  graph jsonb not null, hacker text, inspector text, quant text,
  primary key (company_id, id)
);
create table public.lab_library (           -- law levers, evidence signals, reference cases
  kind text not null check (kind in ('law_lever','evidence_signal','reference_case')),
  id text not null, sort int not null default 0, payload jsonb not null,
  primary key (kind, id)
);

alter table public.company_books enable row level security;
alter table public.monthly_financials enable row level security;
alter table public.opportunities enable row level security;
alter table public.connectors enable row level security;
alter table public.automations enable row level security;
alter table public.audit_events enable row level security;
alter table public.company_state enable row level security;
alter table public.tax_parameters enable row level security;
alter table public.lab_sources enable row level security;
alter table public.scenarios enable row level security;
alter table public.lab_library enable row level security;

create policy "tax parameters readable" on public.tax_parameters for select to anon, authenticated using (true);
revoke all on public.company_books, public.monthly_financials, public.opportunities, public.connectors,
  public.automations, public.audit_events, public.company_state, public.lab_sources, public.scenarios, public.lab_library
  from anon, authenticated;
revoke insert, update, delete, truncate on public.tax_parameters from anon, authenticated;

-- Retrieval now also returns source title + publication date (what the Intel view displays).
drop function if exists public.search_scheme_rules(extensions.vector, int, float, text[], text[]);
create function public.search_scheme_rules(
  query_embedding extensions.vector(384), match_count int default 10, min_similarity float default 0.25,
  filter_slugs text[] default null, filter_types text[] default null
)
returns table (rule_id uuid, scheme_slug text, scheme_name text, rule_type text, text text, legal_ref text,
               source_url text, source_title text, published_at date, similarity float)
language sql stable security invoker set search_path = ''
as $$
  select r.id, s.slug, s.name, r.rule_type, r.text, r.legal_ref, d.url, d.title, d.published_at,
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
