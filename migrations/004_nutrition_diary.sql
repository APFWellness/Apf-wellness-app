alter table clients add column if not exists water_target_oz integer not null default 80;
alter table clients add column if not exists nutrition_notes text not null default '';

alter table nutrition_logs add column if not exists serving_qty numeric not null default 1;
alter table nutrition_logs add column if not exists serving_unit text not null default 'serving';
alter table nutrition_logs add column if not exists servings numeric not null default 1;
alter table nutrition_logs add column if not exists food_id uuid;

create table if not exists food_library (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  name text not null,
  category text not null,
  serving_qty numeric not null,
  serving_unit text not null,
  calories numeric not null,
  protein numeric not null,
  carbs numeric not null,
  fats numeric not null
);

create table if not exists water_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  logged_on date not null,
  ounces numeric not null default 0,
  unique (client_id, logged_on)
);

create table if not exists nutrition_day_notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  logged_on date not null,
  body text not null default '',
  updated_at timestamptz not null default now(),
  unique (client_id, logged_on)
);

create index if not exists food_library_scope_idx on food_library (scope, name);
create index if not exists water_logs_client_day_idx on water_logs (client_id, logged_on);

insert into food_library (id, scope, name, category, serving_qty, serving_unit, calories, protein, carbs, fats) values
  ('11111111-1111-4111-8111-000000013001', 'production', 'Chicken breast, cooked', 'Protein', 100, 'g', 165, 31, 0, 3.6),
  ('11111111-1111-4111-8111-000000013002', 'production', 'Chicken thigh, cooked', 'Protein', 100, 'g', 209, 26, 0, 10.9),
  ('11111111-1111-4111-8111-000000013003', 'production', 'Ground turkey 93% lean', 'Protein', 100, 'g', 176, 27, 0, 8),
  ('11111111-1111-4111-8111-000000013004', 'production', 'Lean ground beef 90%', 'Protein', 100, 'g', 176, 20, 0, 10),
  ('11111111-1111-4111-8111-000000013005', 'production', 'Salmon, cooked', 'Protein', 100, 'g', 206, 22, 0, 12),
  ('11111111-1111-4111-8111-000000013006', 'production', 'Tuna, canned in water', 'Protein', 100, 'g', 86, 19, 0, 1),
  ('11111111-1111-4111-8111-000000013007', 'production', 'Shrimp, cooked', 'Protein', 100, 'g', 99, 24, 0, 0.3),
  ('11111111-1111-4111-8111-000000013008', 'production', 'Egg, large', 'Protein', 1, 'egg', 72, 6.3, 0.4, 4.8),
  ('11111111-1111-4111-8111-000000013009', 'production', 'Egg whites', 'Protein', 100, 'g', 52, 11, 0.7, 0.2),
  ('11111111-1111-4111-8111-000000013010', 'production', 'Nonfat Greek yogurt', 'Dairy', 170, 'g', 100, 17, 6, 0.7),
  ('11111111-1111-4111-8111-000000013011', 'production', 'Cottage cheese, 2%', 'Dairy', 113, 'g', 92, 12, 5, 2.5),
  ('11111111-1111-4111-8111-000000013012', 'production', 'Whey protein powder', 'Studio staple', 1, 'scoop', 120, 24, 3, 1.5),
  ('11111111-1111-4111-8111-000000013013', 'production', 'Ready-to-drink protein shake', 'Studio staple', 1, 'bottle', 160, 30, 5, 2.5),
  ('11111111-1111-4111-8111-000000013014', 'production', 'Firm tofu', 'Protein', 100, 'g', 144, 17, 3, 9),
  ('11111111-1111-4111-8111-000000013015', 'production', 'Tempeh', 'Protein', 100, 'g', 192, 20, 8, 11),
  ('11111111-1111-4111-8111-000000013016', 'production', 'White rice, cooked', 'Carb', 100, 'g', 130, 2.7, 28, 0.3),
  ('11111111-1111-4111-8111-000000013017', 'production', 'Brown rice, cooked', 'Carb', 100, 'g', 123, 2.7, 26, 1),
  ('11111111-1111-4111-8111-000000013018', 'production', 'Rolled oats, dry', 'Carb', 40, 'g', 150, 5, 27, 3),
  ('11111111-1111-4111-8111-000000013019', 'production', 'Sweet potato, baked', 'Carb', 100, 'g', 90, 2, 21, 0.2),
  ('11111111-1111-4111-8111-000000013020', 'production', 'Potato, baked', 'Carb', 100, 'g', 93, 2.5, 21, 0.1),
  ('11111111-1111-4111-8111-000000013021', 'production', 'Sourdough bread', 'Carb', 1, 'slice', 93, 4, 18, 0.6),
  ('11111111-1111-4111-8111-000000013022', 'production', 'Whole wheat tortilla', 'Carb', 1, 'tortilla', 120, 4, 20, 3),
  ('11111111-1111-4111-8111-000000013023', 'production', 'Banana', 'Fruit', 1, 'medium', 105, 1.3, 27, 0.4),
  ('11111111-1111-4111-8111-000000013024', 'production', 'Apple', 'Fruit', 1, 'medium', 95, 0.5, 25, 0.3),
  ('11111111-1111-4111-8111-000000013025', 'production', 'Blueberries', 'Fruit', 100, 'g', 57, 0.7, 14, 0.3),
  ('11111111-1111-4111-8111-000000013026', 'production', 'Strawberries', 'Fruit', 100, 'g', 32, 0.7, 8, 0.3),
  ('11111111-1111-4111-8111-000000013027', 'production', 'Avocado', 'Fat', 50, 'g', 80, 1, 4, 7),
  ('11111111-1111-4111-8111-000000013028', 'production', 'Almonds', 'Fat', 28, 'g', 164, 6, 6, 14),
  ('11111111-1111-4111-8111-000000013029', 'production', 'Peanut butter', 'Fat', 32, 'g', 191, 7, 7, 16),
  ('11111111-1111-4111-8111-000000013030', 'production', 'Olive oil', 'Fat', 14, 'g', 119, 0, 0, 14),
  ('11111111-1111-4111-8111-000000013031', 'production', 'Cheddar cheese', 'Dairy', 28, 'g', 114, 7, 0.4, 9),
  ('11111111-1111-4111-8111-000000013032', 'production', 'Broccoli, cooked', 'Vegetable', 100, 'g', 35, 2.4, 7, 0.4),
  ('11111111-1111-4111-8111-000000013033', 'production', 'Spinach, raw', 'Vegetable', 100, 'g', 23, 2.9, 3.6, 0.4),
  ('11111111-1111-4111-8111-000000013034', 'production', 'Mixed greens', 'Vegetable', 100, 'g', 20, 2, 3, 0.3),
  ('11111111-1111-4111-8111-000000013035', 'production', 'Black beans, cooked', 'Carb', 100, 'g', 132, 8.9, 24, 0.5),
  ('11111111-1111-4111-8111-000000013036', 'production', 'Quinoa, cooked', 'Carb', 100, 'g', 120, 4.4, 21, 1.9),
  ('11111111-1111-4111-8111-000000013037', 'production', 'APF chicken rice bowl', 'Studio staple', 1, 'bowl', 520, 42, 48, 14),
  ('11111111-1111-4111-8111-000000013038', 'production', 'Greek yogurt berry bowl', 'Studio staple', 1, 'bowl', 380, 32, 36, 10),
  ('11111111-1111-4111-8111-000000013039', 'production', 'Protein pancakes', 'Studio staple', 1, 'serving', 360, 28, 34, 9),
  ('11111111-1111-4111-8111-000000013040', 'production', 'Turkey chili', 'Studio staple', 1, 'cup', 280, 28, 22, 8),
  ('11111111-1111-4111-8111-000000013041', 'production', 'Egg white veggie scramble', 'Studio staple', 1, 'serving', 240, 28, 12, 8),
  ('11111111-1111-4111-8111-000000013042', 'production', 'Salmon salad plate', 'Studio staple', 1, 'plate', 460, 36, 18, 24),
  ('11111111-1111-4111-8111-000000013043', 'production', 'Cottage cheese and berries', 'Studio staple', 1, 'bowl', 290, 28, 24, 6),
  ('11111111-1111-4111-8111-000000013044', 'production', 'Overnight oats', 'Studio staple', 1, 'jar', 410, 24, 52, 10),
  ('11111111-1111-4111-8111-000000013045', 'production', 'Turkey wrap', 'Studio staple', 1, 'wrap', 490, 38, 42, 16);

insert into water_logs (id, client_id, logged_on, ounces)
select gen_random_uuid(), c.id, d.logged_on, d.ounces
from clients c
join (
  values
    ('Sarah Mitchell', '2026-12-21'::date, 64),
    ('Sarah Mitchell', '2026-12-22'::date, 48),
    ('Jennifer Walsh', '2026-12-22'::date, 72),
    ('Michelle Torres', '2026-12-22'::date, 40),
    ('Rachel Kim', '2026-12-22'::date, 32),
    ('Lauren Bennett', '2026-12-22'::date, 24)
) as d(name, logged_on, ounces) on d.name = c.name
where c.scope = 'production';

insert into nutrition_day_notes (id, client_id, logged_on, body)
select gen_random_uuid(), c.id, '2026-12-22', 'Protein is landing well. Add a vegetable at dinner and keep water moving this afternoon.'
from clients c
where c.scope = 'production' and c.name = 'Sarah Mitchell';

update clients set nutrition_notes = 'Aim for 100g+ protein daily. Build meals around a palm of protein, a fist of carbs, and color from produce.'
where scope = 'production';
