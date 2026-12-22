-- Extra measurements a client chooses to track. Trainers keep the 8 studio fields.

create table if not exists client_custom_measurements (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  name text not null,
  unit text not null default '',
  value numeric not null,
  logged_on date not null,
  created_at timestamptz not null default now()
);

create index if not exists client_custom_measurements_client_idx
  on client_custom_measurements (client_id, name, logged_on);
