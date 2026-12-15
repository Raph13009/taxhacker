create table public.scheme_documents (
  scheme_slug  text not null,
  document_id  uuid not null references public.source_documents(id) on delete cascade,
  primary key (scheme_slug, document_id)
);
alter table public.scheme_documents enable row level security;
revoke all on public.scheme_documents from anon, authenticated;
