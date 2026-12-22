-- Single-use setup links for trainer and client passwords.

create table if not exists password_setup_tokens (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  account_type text not null check (account_type in ('trainer', 'client')),
  account_id uuid not null,
  scope text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists password_setup_tokens_account_idx
  on password_setup_tokens (scope, account_type, account_id);
