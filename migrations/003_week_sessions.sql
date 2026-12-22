-- Completed Monday sessions so the roster shows mixed, realistic compliance.
insert into workout_sessions (id, client_id, workout_id, started_at, completed_at, status)
select gen_random_uuid(), c.id, w.id, '2026-12-21T16:00:00Z', '2026-12-21T17:05:00Z', 'completed'
from clients c
join workouts w
  on w.program_id = c.program_id
 and w.week_number = c.current_week
 and w.weekday = 1
where c.scope = 'production'
  and c.name in ('Sarah Mitchell', 'Jennifer Walsh', 'Michelle Torres');
