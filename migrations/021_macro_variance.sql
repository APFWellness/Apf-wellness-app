-- Per-client window for judging whether logged macros are on target.

alter table clients add column if not exists macro_variance_mode text not null default 'grams';
alter table clients add column if not exists macro_variance_value numeric not null default 5;
