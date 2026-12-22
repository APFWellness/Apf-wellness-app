-- Standalone client logins. Trainer accounts stay separate, so a shared email
-- can sign in as Trainer or Client depending on the Sign In role toggle.

create table if not exists client_accounts (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  client_id uuid not null references clients(id) on delete cascade,
  name text not null,
  email text,
  password_hash text,
  unique (scope, client_id)
);

create unique index if not exists client_accounts_email_idx
  on client_accounts (scope, lower(email))
  where email is not null and email <> '';

create table if not exists client_sessions (
  id uuid primary key default gen_random_uuid(),
  client_account_id uuid not null references client_accounts(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

update clients
set email = 'lasharadaviscpt@gmail.com'
where trainerize_id = 17321414
  and (email is null or email = '');

insert into client_accounts (id, scope, client_id, name, email, password_hash)
select gen_random_uuid(), c.scope, c.id, c.name, nullif(c.email, ''), null
from clients c
where not exists (
  select 1 from client_accounts a where a.client_id = c.id and a.scope = c.scope
);
