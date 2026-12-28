-- Carry the last end-of-workout note into the next session of the same workout,
-- and remember which note text already notified the trainer.
alter table workout_sessions add column if not exists notes_notified text not null default '';
