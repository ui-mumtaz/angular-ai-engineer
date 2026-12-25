-- One row for each model call: who, what for, how much, how long. Never the question or the answer.
create table usage_events (
  id           bigint generated always as identity primary key,
  at           timestamptz not null default now(),
  customer_id  text not null,
  feature      text not null,
  provider     text not null,
  model        text not null,
  -- reserved: the call is running. unknown: it ended without a bill, so we keep the reserved amount.
  status       text not null default 'reserved' check (status in ('reserved', 'done', 'failed', 'unknown')),
  reserved_usd numeric(14, 9) not null check (reserved_usd >= 0),
  cost_usd     numeric(14, 9),
  input_tokens int, cached_tokens int, written_tokens int, output_tokens int,
  ms int, first_text_ms int,
  error text,
  provider_request_id text
);
create index usage_events_customer on usage_events (customer_id, at);
