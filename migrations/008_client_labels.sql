-- Keep LaShara's roster name clear, and keep the Thursday check-in text from the export.
update clients
set name = 'LaShara Davis'
where trainerize_id = 17321414;

update program_calendar
set label = 'Lower 3 Glute Shape + Accountability Check',
    workout_name = 'Lower 3 Glute Shape'
where program_id in (select id from programs where name = 'La Shara''s program')
  and weekday = 4;
