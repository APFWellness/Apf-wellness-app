-- Clients can add their own cardio and strength workouts.

alter table workouts alter column program_id drop not null;
alter table workouts add column if not exists client_id uuid references clients(id) on delete cascade;
alter table workouts add column if not exists scheduled_on date;
alter table workouts add column if not exists source text not null default 'program';

alter table client_cardio_sessions add column if not exists source text not null default 'coach';
alter table client_cardio_sessions add column if not exists calories numeric;
alter table client_cardio_sessions add column if not exists distance_unit text not null default 'mi';

create index if not exists workouts_client_day_idx on workouts (client_id, scheduled_on);
