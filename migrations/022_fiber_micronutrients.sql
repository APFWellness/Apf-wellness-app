-- Fiber goals and micronutrients on foods, logs, and client watch targets.

alter table client_day_targets add column if not exists fiber_target numeric not null default 25;

alter table clients add column if not exists sodium_limit_mg numeric not null default 2300;
alter table clients add column if not exists sugar_limit_g numeric;
alter table clients add column if not exists saturated_fat_limit_g numeric;
alter table clients add column if not exists cholesterol_limit_mg numeric;
alter table clients add column if not exists potassium_goal_mg numeric;
alter table clients add column if not exists calcium_goal_mg numeric;
alter table clients add column if not exists iron_goal_mg numeric;
alter table clients add column if not exists vitamin_d_goal_mcg numeric;

alter table food_library add column if not exists fiber numeric not null default 0;
alter table food_library add column if not exists sodium_mg numeric not null default 0;
alter table food_library add column if not exists sugar numeric not null default 0;
alter table food_library add column if not exists saturated_fat numeric not null default 0;
alter table food_library add column if not exists cholesterol_mg numeric not null default 0;
alter table food_library add column if not exists potassium_mg numeric not null default 0;
alter table food_library add column if not exists calcium_mg numeric not null default 0;
alter table food_library add column if not exists iron_mg numeric not null default 0;
alter table food_library add column if not exists vitamin_d_mcg numeric not null default 0;

alter table saved_foods add column if not exists fiber numeric not null default 0;
alter table saved_foods add column if not exists sodium_mg numeric not null default 0;
alter table saved_foods add column if not exists sugar numeric not null default 0;
alter table saved_foods add column if not exists saturated_fat numeric not null default 0;
alter table saved_foods add column if not exists cholesterol_mg numeric not null default 0;
alter table saved_foods add column if not exists potassium_mg numeric not null default 0;
alter table saved_foods add column if not exists calcium_mg numeric not null default 0;
alter table saved_foods add column if not exists iron_mg numeric not null default 0;
alter table saved_foods add column if not exists vitamin_d_mcg numeric not null default 0;

alter table nutrition_logs add column if not exists fiber numeric not null default 0;
alter table nutrition_logs add column if not exists sodium_mg numeric not null default 0;
alter table nutrition_logs add column if not exists sugar numeric not null default 0;
alter table nutrition_logs add column if not exists saturated_fat numeric not null default 0;
alter table nutrition_logs add column if not exists cholesterol_mg numeric not null default 0;
alter table nutrition_logs add column if not exists potassium_mg numeric not null default 0;
alter table nutrition_logs add column if not exists calcium_mg numeric not null default 0;
alter table nutrition_logs add column if not exists iron_mg numeric not null default 0;
alter table nutrition_logs add column if not exists vitamin_d_mcg numeric not null default 0;

update food_library set
  fiber = case
    when category ilike '%vegetable%' or name ilike '%broccoli%' or name ilike '%spinach%' then 2.6
    when category ilike '%fruit%' or name ilike '%apple%' or name ilike '%berr%' then 2.4
    when category ilike '%carb%' or name ilike '%oat%' or name ilike '%rice%' or name ilike '%potato%' then 1.8
    when name ilike '%bean%' or name ilike '%lentil%' then 6.5
    else 0.2
  end,
  sodium_mg = case
    when category ilike '%protein%' or name ilike '%chicken%' or name ilike '%beef%' or name ilike '%turkey%' then 74
    when name ilike '%salmon%' or name ilike '%fish%' then 59
    when category ilike '%dairy%' or name ilike '%yogurt%' or name ilike '%cheese%' then 65
    when name ilike '%bread%' then 490
    else 18
  end,
  sugar = case
    when category ilike '%fruit%' then 10
    when category ilike '%dairy%' then 4.5
    else 0.6
  end,
  saturated_fat = case
    when name ilike '%beef%' then 4.2
    when name ilike '%cheese%' then 6
    when category ilike '%protein%' then 1.2
    else 0.3
  end,
  cholesterol_mg = case
    when name ilike '%egg%' then 186
    when category ilike '%protein%' then 75
    when category ilike '%dairy%' then 15
    else 0
  end,
  potassium_mg = case
    when name ilike '%potato%' then 420
    when category ilike '%fruit%' then 180
    when category ilike '%vegetable%' then 250
    when category ilike '%protein%' then 320
    else 90
  end,
  calcium_mg = case
    when category ilike '%dairy%' then 120
    when name ilike '%spinach%' or name ilike '%kale%' then 99
    else 18
  end,
  iron_mg = case
    when name ilike '%beef%' then 2.6
    when name ilike '%spinach%' then 2.7
    when category ilike '%protein%' then 1.1
    else 0.4
  end,
  vitamin_d_mcg = case
    when name ilike '%salmon%' then 11
    when name ilike '%egg%' then 2
    when category ilike '%dairy%' then 1.2
    else 0.1
  end
where fiber = 0 and sodium_mg = 0;
