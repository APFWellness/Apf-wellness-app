-- Trainer-controlled macro edits, and circumference check-ins.

alter table clients add column if not exists can_edit_own_macros boolean not null default false;

create table if not exists macro_approval_requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  requested_note text not null default '',
  requested_targets_json jsonb,
  request_type text not null check (request_type in ('permission', 'targets')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by_trainer_id uuid
);

create index if not exists macro_approval_requests_client_idx
  on macro_approval_requests (client_id, status, created_at desc);

alter table body_stats add column if not exists chest_in numeric;
alter table body_stats add column if not exists waist_in numeric;
alter table body_stats add column if not exists belly_button_in numeric;
alter table body_stats add column if not exists under_belly_button_in numeric;
alter table body_stats add column if not exists hips_in numeric;
alter table body_stats add column if not exists upper_thigh_in numeric;
