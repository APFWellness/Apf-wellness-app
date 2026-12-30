-- Rework Powerlifting meet prep weeks 12 and 13. Existing workout logs stay attached.

alter table program_habits add column if not exists week_number integer;
alter table program_habits add column if not exists weekday integer;

update programs
set description = '13-week meet prep: accumulation, intensification, peaking, a week 12 peak, and a week 13 deload before the Saturday meet.'
where name = 'Powerlifting meet prep';

update program_phases
set note = 'Weeks 1-4 accumulation, 5-8 intensification, 9-11 peaking, 12 peak week, 13 deload and meet week. Saturday of week 13 is competition day.'
where name = 'Meet prep'
  and program_id in (select id from programs where name = 'Powerlifting meet prep');

do $$
declare
  program_row record;
  workout_row record;
  next_exercise_id uuid;
  habit_day date;
  sub record;
begin
  for program_row in
    select id, scope from programs where name = 'Powerlifting meet prep'
  loop
    -- Week 12 peak. Last heavy deadlift is Monday. Friday stays light. Accessories come off.
    update workouts set
      name = 'Deadlift peak', weekday = 1, day_number = 1,
      focus = 'Peak week',
      est_duration_min = 40,
      instruction = 'Peak week. Last heavy deadlift of the prep. Work up to 3 singles at 92% of 1RM. No accessories. Stop while the lifts still look sharp.'
    where program_id = program_row.id and week_number = 12 and day_number = 1;

    update workouts set
      name = 'Squat peak', weekday = 2, day_number = 2,
      focus = 'Peak week',
      est_duration_min = 40,
      instruction = 'Peak week. Work up to 3 singles at 93% of 1RM. No accessories.'
    where program_id = program_row.id and week_number = 12 and day_number = 2;

    update workouts set
      name = 'Bench peak', weekday = 4, day_number = 3,
      focus = 'Peak week',
      est_duration_min = 35,
      instruction = 'Peak week. Work up to 3 singles at 91% of 1RM. No accessories.'
    where program_id = program_row.id and week_number = 12 and day_number = 3;

    update workouts set
      name = 'Light bench', weekday = 5, day_number = 4,
      focus = 'Peak week · light Friday',
      est_duration_min = 25,
      instruction = 'Peak week, light Friday. Bench 2 sets of 3 at 70% of 1RM. No accessories. Leave the session feeling fresh.'
    where program_id = program_row.id and week_number = 12 and day_number = 4;

    -- Point each peak session at the matching main lift and drop unlogged accessories.
    for workout_row in
      select id, name from workouts where program_id = program_row.id and week_number = 12
    loop
      select e.id into next_exercise_id
      from exercises e
      where e.scope = program_row.scope
        and e.video_url is not null and e.video_url <> ''
        and lower(e.name) = case
          when workout_row.name = 'Deadlift peak' then 'conventional deadlift'
          when workout_row.name = 'Squat peak' then 'barbell back squat'
          else 'barbell bench press'
        end
      order by e.id limit 1;

      if next_exercise_id is not null then
        update workout_exercises
        set exercise_id = next_exercise_id,
            sets = case when workout_row.name = 'Light bench' then 2 else 3 end,
            reps = case when workout_row.name = 'Light bench' then '3' else '1' end,
            target_load = case
              when workout_row.name = 'Deadlift peak' then '92%'
              when workout_row.name = 'Squat peak' then '93%'
              when workout_row.name = 'Bench peak' then '91%'
              else '70%'
            end,
            rest_seconds = 180,
            main_lift = case
              when workout_row.name = 'Deadlift peak' then 'deadlift'
              when workout_row.name = 'Squat peak' then 'squat'
              else 'bench'
            end
        where workout_id = workout_row.id and sort_order = 1;
      end if;

      delete from workout_exercises we
      where we.workout_id = workout_row.id
        and we.sort_order > 1
        and not exists (select 1 from set_logs sl where sl.workout_exercise_id = we.id);
    end loop;

    -- Week 13 deload session on Monday. Competition Saturday stays as it is.
    update workouts set
      name = 'Deload openers',
      weekday = 1,
      day_number = 1,
      focus = 'Deload week',
      est_duration_min = 35,
      instruction = 'Deload week, Monday. Short and easy. Squat 1 single at 90%, bench 1 single at 90%, deadlift 1 easy pull at 70%. Practice the commands. No accessories. This is not a training day.'
    where program_id = program_row.id and week_number = 13 and name in ('Primer', 'Deload openers');

    for workout_row in
      select id from workouts where program_id = program_row.id and week_number = 13 and name = 'Deload openers'
    loop
      update workout_exercises set sets = 1, reps = '1', target_load = '90%', rest_seconds = 120
      where workout_id = workout_row.id and main_lift in ('squat', 'bench');
      update workout_exercises set sets = 1, reps = '1', target_load = '70%', rest_seconds = 120
      where workout_id = workout_row.id and main_lift = 'deadlift';
    end loop;

    update workouts set
      focus = 'Meet day',
      instruction = 'Competition day. Warm up, then take the suggested first, second, and third attempts. Between lifts, eat familiar easy food and drink to thirst. Nothing new on meet day.'
    where program_id = program_row.id and week_number = 13 and name = 'Competition';

    insert into program_habits (id, program_id, name, target, notes, week_number, weekday)
    select md5(program_row.id::text || '-habit-' || item.weekday)::uuid, program_row.id, item.name, item.target, item.notes, 13, item.weekday
    from (values
      (1, 'Meet week: commands and openers', 'Short session', 'Practice squat, bench, and deadlift commands. Keep the session easy and stop on time.'),
      (2, 'Meet week: attempts and gear', 'Pack and check', 'Finalize openers, second attempts, and third attempts with your coach. Check approved kit, belt, shoes, singlet, wraps if you use them, and membership card.'),
      (3, 'Meet week: weigh-in and packing', 'Confirm the time', 'Confirm the meet weigh-in time. Eat familiar meals and drink normally. Do not start an aggressive water cut. Pack the meet bag.'),
      (4, 'Meet week: rest and travel', 'No lifting', 'Rest. Travel if needed. Keep meals familiar, drink with meals, and protect sleep.'),
      (5, 'Meet week: day before the meet', 'Early night', 'Rest. A few empty-bar reps are enough if you feel stiff. Recheck the bag and go to bed early. If weigh-in is today, follow the posted time and eat and drink normally afterward.'),
      (6, 'Meet day: fuel between lifts', 'Familiar food', 'After weigh-in, eat and drink normally. Between lifts use familiar easy food and fluids. Nothing new on meet day.')
    ) as item(weekday, name, target, notes)
    where not exists (
      select 1 from program_habits h where h.program_id = program_row.id and h.name = item.name
    );
  end loop;

  -- Give already subscribed clients the same dated meet-week habits.
  for sub in
    select s.client_id, s.starts_on, s.program_id
    from client_program_subscriptions s
    join programs p on p.id = s.program_id
    where p.name = 'Powerlifting meet prep'
  loop
    insert into habits (id, client_id, name, sort_order, notes, target, starts_on, ends_on, repeat_mode)
    select md5(sub.client_id::text || h.name)::uuid, sub.client_id, h.name, 99, h.notes, h.target,
      (date_trunc('week', sub.starts_on::timestamp)::date + ((h.week_number - 1) * 7) + (h.weekday - 1)),
      (date_trunc('week', sub.starts_on::timestamp)::date + ((h.week_number - 1) * 7) + (h.weekday - 1)),
      'once'
    from program_habits h
    where h.program_id = sub.program_id and h.week_number = 13
      and not exists (
        select 1 from habits existing where existing.client_id = sub.client_id and lower(existing.name) = lower(h.name)
      );
  end loop;
end $$;
