create extension if not exists vector;

-- One row for each file. If somebody forgets the audience, the document is hidden, and not public.
create table documents (
  file        text primary key,
  fingerprint text not null,
  customer_id text,                          -- null: for every customer
  audience    text not null default 'staff' check (audience in ('customers', 'staff')),
  title       text,
  kind        text,
  bytes       int,
  loaded_at   timestamptz not null default now()
);
create index documents_customer on documents (customer_id);

create table passages (
  id        text primary key,
  file      text not null references documents (file) on delete cascade, -- no document, no passages
  position  int  not null,
  title     text not null,
  section   text not null,
  body      text not null,
  meta      jsonb not null default '{}',
  model     text not null,                   -- vectors of two models can't be compared
  embedding vector(1536) not null,
  words     tsvector generated always as (
    setweight(to_tsvector('english', title || ' ' || section), 'A') || setweight(to_tsvector('english', body), 'B')
  ) stored
);
create index passages_file on passages (file);
create index passages_words on passages using gin (words);
create index passages_meta on passages using gin (meta jsonb_path_ops);
create index passages_embedding on passages using hnsw (embedding vector_cosine_ops);
