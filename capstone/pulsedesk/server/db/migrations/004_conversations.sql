-- A conversation belongs to one person, and not to the whole company of this person.
create table conversations (
  id          uuid primary key default gen_random_uuid(),
  customer_id text not null references customers (id),
  user_id     text not null references users (id) on delete cascade,
  title       text not null check (length(title) between 1 and 120),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index conversations_user on conversations (user_id, updated_at desc);

create table messages (
  id              bigint generated always as identity primary key,
  conversation_id uuid not null references conversations (id) on delete cascade,
  customer_id     text not null,
  user_id         text not null,
  request_id      uuid not null,             -- the browser makes one for each question, and sends it again when it retries
  role            text not null check (role in ('user', 'assistant')),
  text            text not null,
  detail          jsonb not null default '{}', -- written by our code: which pages were read, which request was made
  helpful         boolean,                   -- the opinion of the person who asked
  at              timestamptz not null default now(),
  unique (conversation_id, request_id, role) -- one question, one answer, however often it is sent
);
create index messages_conversation on messages (conversation_id, id);

alter table conversations enable row level security;
alter table messages enable row level security;
grant select, insert, update (title, updated_at), delete on conversations to pulsedesk_app;
grant select, insert, update (helpful) on messages to pulsedesk_app;
create policy own_conversations on conversations to pulsedesk_app
  using (customer_id = nullif(current_setting('app.customer_id', true), '') and user_id = nullif(current_setting('app.user_id', true), ''));
create policy own_messages on messages to pulsedesk_app
  using (customer_id = nullif(current_setting('app.customer_id', true), '') and user_id = nullif(current_setting('app.user_id', true), ''));
