-- Studio-wide custom foods, optional import source, and client profile fields.

alter table food_library add column if not exists source_url text;
alter table food_library add column if not exists created_by_kind text;
alter table food_library add column if not exists created_by_id uuid;

create index if not exists food_library_scope_name_idx
  on food_library (scope, lower(name));

alter table clients add column if not exists phone text not null default '';
alter table clients add column if not exists date_of_birth date;
alter table clients add column if not exists gender text not null default '';
alter table clients add column if not exists height_cm numeric;
alter table clients add column if not exists preferred_units text not null default 'imperial';
alter table clients add column if not exists emergency_contact_name text not null default '';
alter table clients add column if not exists emergency_contact_phone text not null default '';
alter table clients add column if not exists fitness_goals text not null default '';
alter table clients add column if not exists health_notes text not null default '';
alter table clients add column if not exists avatar_media_id uuid references media(id) on delete set null;
