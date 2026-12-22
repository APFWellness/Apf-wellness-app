-- Slow repeated password guesses, and remember who uploaded each file.

create table if not exists auth_login_attempts (
  scope text not null,
  role text not null,
  email text not null,
  failed_count integer not null default 0,
  window_started_at timestamptz not null default now(),
  locked_until timestamptz,
  primary key (scope, role, email)
);

alter table media add column if not exists uploaded_by text;
