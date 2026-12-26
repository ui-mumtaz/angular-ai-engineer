create table orders (
  id          text primary key,
  customer_id text not null references customers (id),
  item        text not null,
  status      text not null check (status in ('processing', 'active', 'refunded')),
  total_cents int  not null check (total_cents >= 0),
  ordered_on  date not null
);
create index orders_customer on orders (customer_id, ordered_on desc);

-- The role for questions about customer data. It can't sign in, it owns nothing, and it sees only the tables that we name here.
-- Roles belong to the whole database server, so a second database may have created it already, maybe in this very moment.
do $$ begin create role pulsedesk_app nologin; exception when duplicate_object or unique_violation then null; end $$;
grant select on orders to pulsedesk_app;

-- The second net: even a query without "where customer_id = …" gets only the rows of one customer.
-- Not set means null, and "customer_id = null" is never true: no customer, no rows.
alter table orders enable row level security;
create policy own_orders on orders to pulsedesk_app
  using (customer_id = nullif(current_setting('app.customer_id', true), ''));
