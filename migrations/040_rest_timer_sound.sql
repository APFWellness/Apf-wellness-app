-- Each signed-in user chooses the sound that plays when a rest timer ends.
alter table viewer_prefs add column if not exists rest_timer_sound text not null default 'chime';
