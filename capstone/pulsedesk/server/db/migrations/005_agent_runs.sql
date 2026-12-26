-- One row for each run of an agent. The steps below are the truth, this row is the summary for people and for the restart.
create table agent_runs (
  id            uuid primary key,
  agent         text not null,
  provider      text not null,          -- a run can only continue with the provider and the model that started it
  model         text not null,
  user_id       text not null,          -- who asked. Never what they may do: permissions are read again
  customer_id   text not null,
  instructions  text not null,          -- the exact text, so the rules don't change in the middle of a run
  goal          text not null,
  planned       boolean not null default false,
  status        text not null default 'running' check (status in ('running', 'done')),
  stop          text,
  answer        text,
  handover      text,
  input_tokens  int not null default 0,
  output_tokens int not null default 0,
  ms            int not null default 0,
  tries         int not null default 1, -- 1, plus one for every restart
  worker        uuid not null,          -- the server process that works on it
  lease_until   timestamptz not null,   -- after this moment, another worker may take it
  conversation_id uuid references conversations (id) on delete cascade, -- where the answer has to go
  request_id    uuid,
  delivered     boolean not null default false, -- the answer is in the conversation. A crash can happen between the two
  created_at    timestamptz not null default now(),
  ended_at      timestamptz,
  check ((status = 'done') = (stop is not null)),
  unique (conversation_id, request_id)
);
create index agent_runs_user on agent_runs (customer_id, user_id, created_at desc);
create index agent_runs_open on agent_runs (lease_until) where status = 'running';

-- What happened, in order. Rows are only added, never changed.
create table agent_steps (
  run_id uuid not null references agent_runs (id) on delete cascade,
  n      int  not null,
  type   text not null,
  event  json not null,                 -- json, not jsonb: it keeps the exact text, and the model's message has to go back unchanged
  at     timestamptz not null default now(),
  primary key (run_id, n)               -- two workers can't both write step 5
);
