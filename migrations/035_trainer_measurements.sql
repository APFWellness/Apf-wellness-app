-- Trainer-only in-studio measurements and body fat assessments.
-- Clients cannot read or write this table; existing body_stats stay separate.

create table if not exists trainer_measurements (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  trainer_id uuid references trainer_accounts(id) on delete set null,
  recorded_by_name text not null,
  logged_on date not null,
  weight numeric,
  body_fat_pct numeric,
  body_fat_method text not null default '',
  lean_mass numeric,
  fat_mass numeric,
  chest_in numeric,
  waist_in numeric,
  belly_button_in numeric,
  under_belly_button_in numeric,
  hips_in numeric,
  upper_thigh_in numeric,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists trainer_measurements_client_idx
  on trainer_measurements (client_id, logged_on desc, created_at desc);
