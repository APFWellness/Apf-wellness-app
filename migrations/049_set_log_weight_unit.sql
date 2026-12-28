-- Remember whether a logged set was pounds, kilograms, or a band.
alter table set_logs add column if not exists weight_unit text;

update set_logs
set weight_unit = case
  when weight is null or btrim(weight) = '' then null
  when weight ~ '^-?[0-9]+(\.[0-9]+)?$' then 'lb'
  else 'band'
end
where weight_unit is null;
