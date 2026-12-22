create table if not exists client_day_targets (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  weekday integer not null,
  day_type text not null default 'Training Day',
  calorie_target integer not null,
  protein_target integer not null,
  carb_target integer not null,
  fat_target integer not null,
  unique (client_id, weekday)
);

create index if not exists client_day_targets_client_idx on client_day_targets (client_id, weekday);

insert into client_day_targets (id, client_id, weekday, day_type, calorie_target, protein_target, carb_target, fat_target)
select
  gen_random_uuid(),
  c.id,
  d.weekday,
  case
    when d.weekday = any (
      case when coalesce(p.days_per_week, 4) >= 5 then array[1,2,3,4,5] else array[1,2,4,5] end
    ) then 'Training Day'
    else 'Rest Day'
  end,
  case
    when d.weekday = any (
      case when coalesce(p.days_per_week, 4) >= 5 then array[1,2,3,4,5] else array[1,2,4,5] end
    ) then c.calorie_target
    else greatest(c.calorie_target - 200, 1200)
  end,
  c.protein_target,
  case
    when d.weekday = any (
      case when coalesce(p.days_per_week, 4) >= 5 then array[1,2,3,4,5] else array[1,2,4,5] end
    ) then c.carb_target
    else greatest(c.carb_target - 40, 60)
  end,
  c.fat_target
from clients c
left join programs p on p.id = c.program_id
cross join (values (1),(2),(3),(4),(5),(6),(7)) as d(weekday)
where c.scope = 'production'
  and not exists (
    select 1 from client_day_targets t where t.client_id = c.id and t.weekday = d.weekday
  );

insert into food_library (id, scope, name, category, serving_qty, serving_unit, calories, protein, carbs, fats) values
  ('11111111-1111-4111-8111-000000013046', 'production', 'Fairlife ultra-filtered milk', 'Grocery', 240, 'ml', 120, 13, 6, 2.5),
  ('11111111-1111-4111-8111-000000013047', 'production', 'Unsweetened almond milk', 'Grocery', 240, 'ml', 30, 1, 1, 2.5),
  ('11111111-1111-4111-8111-000000013048', 'production', 'Oikos Triple Zero yogurt', 'Grocery', 150, 'g', 90, 15, 7, 0),
  ('11111111-1111-4111-8111-000000013049', 'production', 'Premier Protein shake', 'Grocery', 1, 'bottle', 160, 30, 5, 3),
  ('11111111-1111-4111-8111-000000013050', 'production', 'String cheese', 'Grocery', 1, 'stick', 80, 7, 1, 6),
  ('11111111-1111-4111-8111-000000013051', 'production', 'Deli turkey breast', 'Grocery', 56, 'g', 60, 12, 2, 1),
  ('11111111-1111-4111-8111-000000013052', 'production', 'Rotisserie chicken breast', 'Grocery', 100, 'g', 140, 27, 0, 3),
  ('11111111-1111-4111-8111-000000013053', 'production', 'Beef jerky', 'Grocery', 28, 'g', 80, 13, 6, 1),
  ('11111111-1111-4111-8111-000000013054', 'production', 'Canned chickpeas', 'Grocery', 100, 'g', 139, 7, 23, 2.6),
  ('11111111-1111-4111-8111-000000013055', 'production', 'Lentils, cooked', 'Grocery', 100, 'g', 116, 9, 20, 0.4),
  ('11111111-1111-4111-8111-000000013056', 'production', 'Edamame, shelled', 'Grocery', 100, 'g', 121, 12, 9, 5),
  ('11111111-1111-4111-8111-000000013057', 'production', 'Pasta, cooked', 'Grocery', 100, 'g', 157, 5.8, 31, 0.9),
  ('11111111-1111-4111-8111-000000013058', 'production', 'Dave''s Killer Bread', 'Grocery', 1, 'slice', 110, 5, 22, 1.5),
  ('11111111-1111-4111-8111-000000013059', 'production', 'English muffin', 'Grocery', 1, 'muffin', 134, 5, 26, 1),
  ('11111111-1111-4111-8111-000000013060', 'production', 'Plain bagel', 'Grocery', 1, 'bagel', 277, 11, 55, 1.4),
  ('11111111-1111-4111-8111-000000013061', 'production', 'Flour tortilla', 'Grocery', 1, 'tortilla', 140, 4, 24, 3.5),
  ('11111111-1111-4111-8111-000000013062', 'production', 'Rice cakes', 'Grocery', 2, 'cakes', 70, 1.4, 15, 0.5),
  ('11111111-1111-4111-8111-000000013063', 'production', 'Baby carrots', 'Grocery', 85, 'g', 35, 0.6, 8, 0.1),
  ('11111111-1111-4111-8111-000000013064', 'production', 'Cucumber', 'Grocery', 100, 'g', 16, 0.7, 3.6, 0.1),
  ('11111111-1111-4111-8111-000000013065', 'production', 'Bell pepper', 'Grocery', 100, 'g', 31, 1, 6, 0.3),
  ('11111111-1111-4111-8111-000000013066', 'production', 'Asparagus, cooked', 'Grocery', 100, 'g', 22, 2.4, 4.1, 0.2),
  ('11111111-1111-4111-8111-000000013067', 'production', 'Green beans, cooked', 'Grocery', 100, 'g', 35, 1.9, 7.9, 0.3),
  ('11111111-1111-4111-8111-000000013068', 'production', 'Hummus', 'Grocery', 30, 'g', 70, 2, 4, 5),
  ('11111111-1111-4111-8111-000000013069', 'production', 'Salsa', 'Grocery', 30, 'g', 10, 0.5, 2, 0),
  ('11111111-1111-4111-8111-000000013070', 'production', 'Honey', 'Grocery', 21, 'g', 64, 0.1, 17, 0),
  ('11111111-1111-4111-8111-000000013071', 'production', 'Granola', 'Grocery', 50, 'g', 220, 5, 32, 8),
  ('11111111-1111-4111-8111-000000013072', 'production', 'Protein bar', 'Grocery', 1, 'bar', 200, 20, 22, 7),
  ('11111111-1111-4111-8111-000000013073', 'production', 'RXBAR chocolate sea salt', 'Grocery', 1, 'bar', 210, 12, 23, 9),
  ('11111111-1111-4111-8111-000000013074', 'production', 'Air-popped popcorn', 'Grocery', 30, 'g', 110, 3.5, 22, 1.3),
  ('11111111-1111-4111-8111-000000013075', 'production', 'Dark chocolate 70%', 'Grocery', 28, 'g', 170, 2, 13, 12),
  ('11111111-1111-4111-8111-000000013076', 'production', 'Cod, cooked', 'Protein', 100, 'g', 105, 23, 0, 0.9),
  ('11111111-1111-4111-8111-000000013077', 'production', 'Tilapia, cooked', 'Protein', 100, 'g', 128, 26, 0, 2.7),
  ('11111111-1111-4111-8111-000000013078', 'production', 'Bison, cooked', 'Protein', 100, 'g', 179, 26, 0, 8),
  ('11111111-1111-4111-8111-000000013079', 'production', 'Mozzarella, part skim', 'Dairy', 28, 'g', 72, 7, 0.8, 4.5),
  ('11111111-1111-4111-8111-000000013080', 'production', '2% milk', 'Dairy', 240, 'ml', 122, 8, 12, 5),
  ('11111111-1111-4111-8111-000000013081', 'production', 'Chipotle chicken bowl', 'Restaurant', 1, 'bowl', 630, 45, 62, 20),
  ('11111111-1111-4111-8111-000000013082', 'production', 'Chick-fil-A grilled nuggets', 'Restaurant', 8, 'nuggets', 130, 25, 1, 3),
  ('11111111-1111-4111-8111-000000013083', 'production', 'Starbucks egg white bites', 'Restaurant', 2, 'bites', 170, 13, 12, 8),
  ('11111111-1111-4111-8111-000000013084', 'production', 'Subway turkey sandwich, 6 inch', 'Restaurant', 1, 'sandwich', 280, 18, 46, 3.5),
  ('11111111-1111-4111-8111-000000013085', 'production', 'Grilled chicken salad', 'Restaurant', 1, 'salad', 420, 38, 18, 22),
  ('11111111-1111-4111-8111-000000013086', 'production', 'Salmon sushi roll', 'Restaurant', 6, 'pieces', 304, 14, 42, 8),
  ('11111111-1111-4111-8111-000000013087', 'production', 'Chicken pho', 'Restaurant', 1, 'bowl', 450, 32, 55, 8),
  ('11111111-1111-4111-8111-000000013088', 'production', 'Burrito bowl, no sour cream', 'Restaurant', 1, 'bowl', 690, 42, 78, 18);
