-- Tokens for other programs. Only the hash, as with the sessions.
create table mcp_tokens (
  token_hash text primary key,
  user_id    text not null references users (id) on delete cascade,
  audience   text not null,                  -- a token for another server is worth nothing here
  scopes     text[] not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index mcp_tokens_user on mcp_tokens (user_id);
