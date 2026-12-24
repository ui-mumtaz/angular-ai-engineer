create extension if not exists vector;

-- One row for each file. The fingerprint tells us if anything changed.
create table documents (
  file        text primary key,
  fingerprint text not null,
  loaded_at   timestamptz not null default now()
);

create table passages (
  id        text primary key,
  file      text not null references documents (file) on delete cascade, -- no document, no passages
  position  int  not null,
  title     text not null,
  section   text not null,
  body      text not null,
  meta      jsonb not null default '{}',
  model     text not null,          -- vectors of two models can't be compared
  embedding vector(1536) not null
);
create index passages_file on passages (file);
