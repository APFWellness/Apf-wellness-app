-- Stop a repeating check-in from a chosen date forward without removing earlier history.
create table if not exists check_in_future_cuts (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null references check_in_series(id) on delete cascade,
  weekday integer,
  cut_on date not null
);

create unique index if not exists check_in_future_cuts_series_weekday_idx
  on check_in_future_cuts (series_id, coalesce(weekday, 0));
