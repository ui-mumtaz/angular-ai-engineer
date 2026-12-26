create table approvals (
  id           uuid primary key default gen_random_uuid(),
  customer_id  text not null references customers (id),
  order_id     text not null references orders (id),
  amount_cents int  not null check (amount_cents > 0),   -- from the order, never from the model
  reason       text not null check (length(reason) between 1 and 500),
  status       text not null default 'waiting' check (status in ('waiting', 'approved', 'done', 'rejected', 'expired')),
  requested_by text not null references users (id),
  request_id   text not null,
  requested_at timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '7 days',
  decided_by   text references users (id),
  decided_at   timestamptz,
  note         text,
  refund_ref   text,
  constraint not_your_own check (decided_by <> requested_by),
  constraint decided_by_a_person check ((status in ('waiting', 'expired')) = (decided_by is null))
);
-- One open or paid request for each order. After a "no", or when it has expired, the customer may ask again.
create unique index approvals_one_per_order on approvals (order_id) where status in ('waiting', 'approved', 'done');

-- What happened, in order. Lines are added and never changed.
create table approval_events (
  id          bigint generated always as identity primary key,
  approval_id uuid not null references approvals (id),
  customer_id text not null references customers (id),
  at          timestamptz not null default now(),
  actor       text not null,              -- a user id, or "system"
  event       text not null check (event in ('requested', 'approved', 'rejected', 'refund_failed', 'refunded', 'expired')),
  detail      jsonb not null default '{}'
);
create index approval_events_approval on approval_events (approval_id, id);
create function keep_history() returns trigger language plpgsql as $$ begin raise exception 'the history can only grow'; end $$;
create trigger keep_history before update or delete on approval_events for each row execute function keep_history();

-- Our own team. It sees every customer, but it may change only what a decision needs.
do $$ begin create role pulsedesk_staff nologin; exception when duplicate_object or unique_violation then null; end $$;
alter table approvals enable row level security;
alter table approval_events enable row level security;

-- A customer may ask and look. There is no "update" here, so nothing that runs for a customer can approve, also not a model.
grant select, insert (customer_id, order_id, amount_cents, reason, requested_by, request_id) on approvals to pulsedesk_app;
grant select, insert (approval_id, customer_id, actor, event, detail) on approval_events to pulsedesk_app;
create policy own_approvals on approvals to pulsedesk_app using (customer_id = nullif(current_setting('app.customer_id', true), ''));
create policy own_events on approval_events to pulsedesk_app using (customer_id = nullif(current_setting('app.customer_id', true), ''))
  with check (customer_id = nullif(current_setting('app.customer_id', true), '') and event = 'requested');

grant select on orders, approvals, approval_events, customers to pulsedesk_staff;
grant update (status) on orders to pulsedesk_staff;
grant update (status, decided_by, decided_at, note, refund_ref) on approvals to pulsedesk_staff;
grant insert (approval_id, customer_id, actor, event, detail) on approval_events to pulsedesk_staff;
create policy staff_orders on orders to pulsedesk_staff using (true);
create policy staff_approvals on approvals to pulsedesk_staff using (true);
create policy staff_events on approval_events to pulsedesk_staff using (true);

-- This table plays the payment provider. In a real product, it belongs to another company, and we can only call it.
create table demo_payments (
  ref          text primary key default 'RF-' || upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  key          text not null unique,      -- the same key pays once
  order_id     text not null,
  amount_cents int  not null,
  at           timestamptz not null default now()
);
