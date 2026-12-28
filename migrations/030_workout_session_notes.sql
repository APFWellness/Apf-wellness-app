-- Optional client notes on a workout session, kept with the same log when it is reopened.

alter table workout_sessions add column if not exists notes text not null default '';
