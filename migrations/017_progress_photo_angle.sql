-- Pose or angle for progress photo comparison.

alter table progress_photos add column if not exists angle text not null default '';
