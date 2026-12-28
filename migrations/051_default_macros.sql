-- Remember the default macro set so custom daily targets can be reconstructed.
alter table clients add column if not exists default_macros_json jsonb;
