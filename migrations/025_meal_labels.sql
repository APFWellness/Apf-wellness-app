-- Rename meal slots to Meal 1–Meal 6. Existing Breakfast/Lunch/Dinner/Snacks logs stay attached.

update nutrition_logs set meal_type = 'Meal 1' where meal_type = 'Breakfast';
update nutrition_logs set meal_type = 'Meal 2' where meal_type = 'Lunch';
update nutrition_logs set meal_type = 'Meal 3' where meal_type = 'Dinner';
update nutrition_logs set meal_type = 'Meal 4' where meal_type in ('Snack', 'Snacks');
