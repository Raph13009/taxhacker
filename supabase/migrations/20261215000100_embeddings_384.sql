-- Switch to gte-small (384 dims). Table is empty at this point, so a drop/re-add is safe.
drop function if exists public.match_legal_chunks(extensions.vector, int, float, text[]);
drop index if exists public.legal_chunks_embedding_idx;
alter table public.legal_chunks drop column embedding;
alter table public.legal_chunks add column embedding extensions.vector(384);
create index legal_chunks_embedding_idx
  on public.legal_chunks using hnsw (embedding extensions.vector_cosine_ops);

create or replace function public.match_legal_chunks(
  query_embedding extensions.vector(384),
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
