-- Clean up a few rotated powerlifting accessories. Logged rows stay attached.
do $$
declare
  program_row record;
  workout_row record;
  swap_row record;
  current_move_id uuid;
  next_exercise_id uuid;
begin
  for program_row in select id, scope from programs where name = 'Powerlifting meet prep' loop
    for swap_row in
      select * from (values
        (9, 11, 'Bench', 'Dumbbell Bentover Row', 'Dumbbell Single Arm Row'),
        (9, 11, 'Deadlift', 'Band Straight Arm Pulldown', 'Neutral Grip Lat Pull Down'),
        (9, 11, 'Deadlift', 'Curtsey Lunge', 'Front Barbell Reverse Lunge')
      ) as swaps(week_from, week_to, workout_name, old_name, new_name)
    loop
      select id into next_exercise_id
      from exercises
      where scope = program_row.scope
        and lower(name) = lower(swap_row.new_name)
        and video_url is not null and video_url <> ''
      order by id limit 1;
      if next_exercise_id is null then
        raise exception 'Missing demo exercise: %', swap_row.new_name;
      end if;

      for workout_row in
        select id from workouts
        where program_id = program_row.id
          and week_number between swap_row.week_from and swap_row.week_to
          and name = swap_row.workout_name
      loop
        select we.id into current_move_id
        from workout_exercises we
        join exercises e on e.id = we.exercise_id
        where we.workout_id = workout_row.id
          and lower(e.name) = lower(swap_row.old_name)
        order by we.sort_order
        limit 1;

        if current_move_id is not null
          and not exists (select 1 from set_logs sl where sl.workout_exercise_id = current_move_id)
          and not exists (
            select 1 from workout_exercises
            where workout_id = workout_row.id and exercise_id = next_exercise_id
          )
        then
          update workout_exercises
          set exercise_id = next_exercise_id
          where id = current_move_id;
        end if;
      end loop;
    end loop;

    update workout_exercises we
    set reps = '30 sec',
        notes = case
          when e.name = 'High Plank' then 'Hold 30 seconds.'
          else 'Hold 30 seconds each side.'
        end
    from workouts w, exercises e
    where we.workout_id = w.id
      and we.exercise_id = e.id
      and w.program_id = program_row.id
      and w.week_number between 5 and 11
      and e.name in ('Copenhagen Plank', 'Pallof Hold w/Cable', 'High Plank')
      and not exists (select 1 from set_logs sl where sl.workout_exercise_id = we.id);
  end loop;
end $$;
