-- In-app trainer alerts when a client logs measurements or submits a check-in.

create table if not exists trainer_client_notices (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references trainer_accounts(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  kind text not null check (kind in ('measurements', 'check_in')),
  body text not null,
  href text not null,
  created_at timestamptz not null default now(),
  seen_at timestamptz
);

create index if not exists trainer_client_notices_trainer_idx
  on trainer_client_notices (trainer_id, seen_at, created_at desc);
