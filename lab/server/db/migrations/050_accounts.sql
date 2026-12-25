create table customers (
  id   text primary key,
  name text not null
);

create table users (
  id            text primary key,
  customer_id   text not null references customers (id),
  email         text not null unique check (email = lower(email)), -- one spelling, or the same person gets two accounts
  name          text not null,
  password_hash text not null,          -- never the password
  can           text[] not null default '{}',
  disabled_at   timestamptz
);

create table sessions (
  token_hash   text primary key,        -- never the token: a stolen backup must not open an account
  user_id      text not null references users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at   timestamptz not null
);
create index sessions_user on sessions (user_id);
