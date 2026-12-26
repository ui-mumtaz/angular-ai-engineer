create table tickets (
  id              bigint generated always as identity (start with 1001) primary key,
  customer_id     text not null references customers (id),
  user_id         text not null references users (id),
  source          text not null check (source in ('form', 'assistant')),
  text            text not null check (length(text) between 1 and 4000),
  facts           jsonb not null default '{}',   -- from our server: what the assistant did before it gave up
  request_id      uuid not null,
  status          text not null default 'open' check (status in ('open', 'answered', 'closed')),
  created_at      timestamptz not null default now(),
  -- Written by a model, a moment later. A ticket without them is still a ticket.
  category text, priority text, sentiment text, summary text, refund_requested boolean,
  triaged_at      timestamptz,
  triage_tries    int not null default 0,
  unique (user_id, request_id)
);
create index tickets_customer on tickets (customer_id, created_at desc);
create index tickets_open on tickets (created_at) where status = 'open';

create table ticket_replies (
  id          bigint generated always as identity primary key,
  ticket_id   bigint not null references tickets (id) on delete cascade,
  customer_id text not null references customers (id), -- of the ticket
  author      text not null references users (id),
  from_team   boolean not null,
  text        text not null check (length(text) between 1 and 4000),
  used_draft  boolean not null default false,          -- did it start as a draft of the model? For our statistics, and never shown to the customer
  request_id  uuid not null,
  at          timestamptz not null default now(),
  unique (author, request_id)
);
create index ticket_replies_ticket on ticket_replies (ticket_id, id);

alter table tickets enable row level security;
alter table ticket_replies enable row level security;
-- A customer sees the tickets of the own company, and can't write anything that only our team or our server may write.
grant select (id, customer_id, user_id, source, text, status, created_at, request_id), insert (customer_id, user_id, source, text, facts, request_id) on tickets to pulsedesk_app;
grant select (id, ticket_id, customer_id, author, from_team, text, at, request_id), insert (ticket_id, customer_id, author, from_team, text, request_id) on ticket_replies to pulsedesk_app;
create policy own_tickets on tickets to pulsedesk_app using (customer_id = nullif(current_setting('app.customer_id', true), ''));
create policy own_replies on ticket_replies to pulsedesk_app using (customer_id = nullif(current_setting('app.customer_id', true), ''))
  with check (customer_id = nullif(current_setting('app.customer_id', true), '') and not from_team);

do $$ begin create role pulsedesk_staff nologin; exception when duplicate_object or unique_violation then null; end $$;
grant select, update (status, category, priority, sentiment, summary, refund_requested, triaged_at, triage_tries) on tickets to pulsedesk_staff;
grant select, insert (ticket_id, customer_id, author, from_team, text, used_draft, request_id) on ticket_replies to pulsedesk_staff;
grant select (id, name) on users to pulsedesk_staff;
create policy staff_tickets on tickets to pulsedesk_staff using (true);
create policy staff_replies on ticket_replies to pulsedesk_staff using (true) with check (from_team);
