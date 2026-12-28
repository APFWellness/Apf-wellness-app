-- Keep accountability check-ins on trainer-chosen days, never as a daily default.

update check_in_series
set repeat_mode = 'weekly',
    weekdays = array[extract(isodow from starts_on)::int],
    interval_days = null
where repeat_mode = 'interval'
  and coalesce(interval_days, 1) <= 1;

update check_in_series
set weekdays = array[extract(isodow from starts_on)::int]
where repeat_mode in ('weekly', 'biweekly')
  and weekdays is not null
  and coalesce(array_length(weekdays, 1), 0) >= 7;
