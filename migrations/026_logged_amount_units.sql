-- Store the amount and unit chosen when a food is logged.

alter table nutrition_logs add column if not exists logged_amount numeric;
alter table nutrition_logs add column if not exists logged_unit text;
alter table nutrition_logs add column if not exists serving_grams numeric;
alter table nutrition_logs add column if not exists serving_ml numeric;

update nutrition_logs
set logged_amount = coalesce(logged_amount, servings, 1),
    logged_unit = coalesce(nullif(logged_unit, ''), 'serving')
where logged_amount is null or logged_unit is null;
