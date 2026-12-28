export type SuggestMacro = "protein" | "carbs" | "fats" | "fiber";
export type SuggestTier = "best" | "good";

export type SuggestFood = {
  name: string;
  macro: SuggestMacro;
  tier: SuggestTier;
  household: string;
  householdGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
};

export const SUGGEST_FOODS: SuggestFood[] = [
  { name: "Bison, cooked", macro: "protein", tier: "best", household: "palm-size piece", householdGrams: 100, calories: 146, protein: 28.4, carbs: 0, fats: 2.4, fiber: 0 },
  { name: "Chicken breast, cooked", macro: "protein", tier: "best", household: "palm-size piece", householdGrams: 100, calories: 165, protein: 31, carbs: 0, fats: 3.6, fiber: 0 },
  { name: "Greek yogurt, no added sugars", macro: "protein", tier: "best", household: "cup", householdGrams: 170, calories: 100, protein: 17, carbs: 6, fats: 0.7, fiber: 0 },
  { name: "Eggs", macro: "protein", tier: "best", household: "large egg", householdGrams: 50, calories: 72, protein: 6.3, carbs: 0.4, fats: 4.8, fiber: 0 },
  { name: "Egg whites", macro: "protein", tier: "best", household: "3 egg whites", householdGrams: 99, calories: 51, protein: 10.8, carbs: 0.7, fats: 0.2, fiber: 0 },
  { name: "White fish, cooked", macro: "protein", tier: "best", household: "palm-size piece", householdGrams: 100, calories: 105, protein: 23, carbs: 0, fats: 1, fiber: 0 },
  { name: "Grass fed beef, cooked", macro: "protein", tier: "best", household: "palm-size piece", householdGrams: 100, calories: 176, protein: 20, carbs: 0, fats: 10, fiber: 0 },
  { name: "Shrimp, cooked", macro: "protein", tier: "best", household: "palm-size serving", householdGrams: 100, calories: 99, protein: 24, carbs: 0.2, fats: 0.3, fiber: 0 },
  { name: "Yellowfin tuna", macro: "protein", tier: "best", household: "palm-size piece", householdGrams: 100, calories: 109, protein: 24.4, carbs: 0, fats: 0.5, fiber: 0 },
  { name: "Turkey breast, cooked", macro: "protein", tier: "best", household: "palm-size piece", householdGrams: 100, calories: 135, protein: 30, carbs: 0, fats: 1, fiber: 0 },
  { name: "Apple", macro: "carbs", tier: "best", household: "medium apple", householdGrams: 182, calories: 95, protein: 0.5, carbs: 25, fats: 0.3, fiber: 4.4 },
  { name: "Banana", macro: "carbs", tier: "best", household: "medium banana", householdGrams: 118, calories: 105, protein: 1.3, carbs: 27, fats: 0.4, fiber: 3.1 },
  { name: "Raspberries", macro: "carbs", tier: "best", household: "cup", householdGrams: 123, calories: 64, protein: 1.5, carbs: 15, fats: 0.8, fiber: 8 },
  { name: "Baked potato", macro: "carbs", tier: "best", household: "medium potato", householdGrams: 173, calories: 161, protein: 4.3, carbs: 37, fats: 0.2, fiber: 3.8 },
  { name: "Sweet potato, baked", macro: "carbs", tier: "best", household: "medium potato", householdGrams: 114, calories: 103, protein: 2.3, carbs: 24, fats: 0.1, fiber: 3.8 },
  { name: "Broccoli, cooked", macro: "carbs", tier: "best", household: "cup", householdGrams: 156, calories: 55, protein: 3.7, carbs: 11, fats: 0.6, fiber: 5.1 },
  { name: "Black beans, cooked", macro: "carbs", tier: "best", household: "cup", householdGrams: 172, calories: 227, protein: 15, carbs: 41, fats: 0.9, fiber: 15 },
  { name: "Edamame, cooked", macro: "carbs", tier: "best", household: "cup", householdGrams: 155, calories: 188, protein: 18.5, carbs: 13.8, fats: 8.1, fiber: 8 },
  { name: "Kidney beans, cooked", macro: "carbs", tier: "best", household: "cup", householdGrams: 177, calories: 225, protein: 15.3, carbs: 40.4, fats: 0.9, fiber: 11.3 },
  { name: "Maple syrup", macro: "carbs", tier: "best", household: "tablespoon", householdGrams: 20, calories: 52, protein: 0, carbs: 13.4, fats: 0, fiber: 0 },
  { name: "Almonds", macro: "fats", tier: "best", household: "small handful", householdGrams: 28, calories: 164, protein: 6, carbs: 6, fats: 14, fiber: 3.5 },
  { name: "Walnuts", macro: "fats", tier: "best", household: "small handful", householdGrams: 28, calories: 185, protein: 4.3, carbs: 3.9, fats: 18.5, fiber: 1.9 },
  { name: "Avocado", macro: "fats", tier: "best", household: "half avocado", householdGrams: 68, calories: 114, protein: 1.3, carbs: 6, fats: 10.5, fiber: 4.6 },
  { name: "Butter", macro: "fats", tier: "best", household: "tablespoon", householdGrams: 14, calories: 102, protein: 0.1, carbs: 0, fats: 11.5, fiber: 0 },
  { name: "Chia seeds", macro: "fats", tier: "best", household: "tablespoon", householdGrams: 12, calories: 58, protein: 2, carbs: 5, fats: 3.7, fiber: 4.1 },
  { name: "Coconut oil", macro: "fats", tier: "best", household: "tablespoon", householdGrams: 14, calories: 121, protein: 0, carbs: 0, fats: 13.5, fiber: 0 },
  { name: "Egg yolk", macro: "fats", tier: "best", household: "large yolk", householdGrams: 17, calories: 55, protein: 2.7, carbs: 0.6, fats: 4.5, fiber: 0 },
  { name: "Flax seeds", macro: "fats", tier: "best", household: "tablespoon", householdGrams: 10, calories: 55, protein: 1.9, carbs: 3, fats: 4.3, fiber: 2.8 },
  { name: "Ghee", macro: "fats", tier: "best", household: "tablespoon", householdGrams: 13, calories: 112, protein: 0, carbs: 0, fats: 12.7, fiber: 0 },
  { name: "Heavy cream", macro: "fats", tier: "best", household: "tablespoon", householdGrams: 15, calories: 51, protein: 0.4, carbs: 0.4, fats: 5.4, fiber: 0 },
  { name: "Hemp seeds", macro: "fats", tier: "best", household: "3 tablespoons", householdGrams: 30, calories: 166, protein: 9.5, carbs: 2.6, fats: 14.6, fiber: 1.2 },
  { name: "MCT oil", macro: "fats", tier: "best", household: "tablespoon", householdGrams: 14, calories: 115, protein: 0, carbs: 0, fats: 14, fiber: 0 },
  { name: "Natural peanut butter", macro: "fats", tier: "best", household: "tablespoon", householdGrams: 16, calories: 94, protein: 4, carbs: 3, fats: 8, fiber: 1 },
  { name: "Olive oil", macro: "fats", tier: "best", household: "tablespoon", householdGrams: 14, calories: 119, protein: 0, carbs: 0, fats: 13.5, fiber: 0 },
  { name: "Olives", macro: "fats", tier: "best", household: "10 olives", householdGrams: 28, calories: 33, protein: 0.2, carbs: 1.1, fats: 3.1, fiber: 0.9 },
  { name: "Sunflower seeds", macro: "fats", tier: "best", household: "small handful", householdGrams: 28, calories: 165, protein: 5.5, carbs: 6.8, fats: 14.1, fiber: 3 },
  { name: "Raspberries", macro: "fiber", tier: "best", household: "cup", householdGrams: 123, calories: 64, protein: 1.5, carbs: 15, fats: 0.8, fiber: 8 },
  { name: "Black beans, cooked", macro: "fiber", tier: "best", household: "cup", householdGrams: 172, calories: 227, protein: 15, carbs: 41, fats: 0.9, fiber: 15 },
  { name: "Kidney beans, cooked", macro: "fiber", tier: "best", household: "cup", householdGrams: 177, calories: 225, protein: 15.3, carbs: 40.4, fats: 0.9, fiber: 11.3 },
  { name: "Avocado", macro: "fiber", tier: "best", household: "half avocado", householdGrams: 68, calories: 114, protein: 1.3, carbs: 6, fats: 10.5, fiber: 4.6 },
  { name: "Chia seeds", macro: "fiber", tier: "best", household: "tablespoon", householdGrams: 12, calories: 58, protein: 2, carbs: 5, fats: 3.7, fiber: 4.1 },
  { name: "Flax seeds", macro: "fiber", tier: "best", household: "tablespoon", householdGrams: 10, calories: 55, protein: 1.9, carbs: 3, fats: 4.3, fiber: 2.8 },
  { name: "Edamame, cooked", macro: "fiber", tier: "best", household: "cup", householdGrams: 155, calories: 188, protein: 18.5, carbs: 13.8, fats: 8.1, fiber: 8 },
  { name: "Broccoli, cooked", macro: "fiber", tier: "best", household: "cup", householdGrams: 156, calories: 55, protein: 3.7, carbs: 11, fats: 0.6, fiber: 5.1 },
  { name: "Cottage cheese", macro: "protein", tier: "good", household: "cup", householdGrams: 226, calories: 163, protein: 28, carbs: 6.2, fats: 2.3, fiber: 0 },
  { name: "Clean protein powder", macro: "protein", tier: "good", household: "scoop", householdGrams: 30, calories: 120, protein: 24, carbs: 3, fats: 1.5, fiber: 1 },
  { name: "Farmer cheese", macro: "protein", tier: "good", household: "ounce", householdGrams: 28, calories: 40, protein: 4, carbs: 1, fats: 2.3, fiber: 0 },
  { name: "Pork tenderloin, cooked", macro: "protein", tier: "good", household: "palm-size piece", householdGrams: 100, calories: 143, protein: 26, carbs: 0, fats: 3.5, fiber: 0 },
  { name: "Turkey bacon", macro: "protein", tier: "good", household: "2 slices", householdGrams: 16, calories: 60, protein: 4.2, carbs: 0.6, fats: 4.6, fiber: 0 },
  { name: "Uncured bacon", macro: "protein", tier: "good", household: "2 slices", householdGrams: 16, calories: 70, protein: 5, carbs: 0.2, fats: 5.4, fiber: 0 },
  { name: "Uncured lunch meat", macro: "protein", tier: "good", household: "2 slices", householdGrams: 56, calories: 60, protein: 10, carbs: 2, fats: 1.5, fiber: 0 },
  { name: "Almond flour", macro: "carbs", tier: "good", household: "1/4 cup", householdGrams: 28, calories: 160, protein: 6, carbs: 6, fats: 14, fiber: 3 },
  { name: "Barley, cooked", macro: "carbs", tier: "good", household: "cup", householdGrams: 157, calories: 193, protein: 3.6, carbs: 44.3, fats: 0.7, fiber: 6 },
  { name: "Basmati rice, cooked", macro: "carbs", tier: "good", household: "cup", householdGrams: 158, calories: 205, protein: 4.3, carbs: 45, fats: 0.4, fiber: 0.6 },
  { name: "Bran", macro: "carbs", tier: "good", household: "1/4 cup", householdGrams: 15, calories: 32, protein: 2.3, carbs: 9.6, fats: 0.6, fiber: 6.4 },
  { name: "Coconut flour", macro: "carbs", tier: "good", household: "2 tablespoons", householdGrams: 14, calories: 60, protein: 3, carbs: 8, fats: 2, fiber: 5 },
  { name: "Couscous, cooked", macro: "carbs", tier: "good", household: "cup", householdGrams: 157, calories: 176, protein: 6, carbs: 36.5, fats: 0.3, fiber: 2.2 },
  { name: "Cream of wheat, cooked", macro: "carbs", tier: "good", household: "cup", householdGrams: 251, calories: 133, protein: 3.8, carbs: 28.4, fats: 0.5, fiber: 1.3 },
  { name: "Homemade sourdough bread", macro: "carbs", tier: "good", household: "slice", householdGrams: 64, calories: 185, protein: 7.6, carbs: 36, fats: 1.2, fiber: 1.5 },
  { name: "Honey", macro: "carbs", tier: "good", household: "tablespoon", householdGrams: 21, calories: 64, protein: 0.1, carbs: 17.3, fats: 0, fiber: 0 },
  { name: "Jasmine rice, cooked", macro: "carbs", tier: "good", household: "cup", householdGrams: 158, calories: 205, protein: 4.2, carbs: 44.5, fats: 0.4, fiber: 0.6 },
  { name: "Lentil pasta, cooked", macro: "carbs", tier: "good", household: "cup", householdGrams: 140, calories: 170, protein: 13, carbs: 32, fats: 1, fiber: 5 },
  { name: "Oat bran cereal", macro: "carbs", tier: "good", household: "1/2 cup dry", householdGrams: 40, calories: 150, protein: 7, carbs: 27, fats: 3, fiber: 6 },
  { name: "Oatmeal, cooked", macro: "carbs", tier: "good", household: "cup", householdGrams: 234, calories: 166, protein: 5.9, carbs: 28, fats: 3.6, fiber: 4 },
  { name: "Pretzels", macro: "carbs", tier: "good", household: "ounce", householdGrams: 28, calories: 108, protein: 2.8, carbs: 22.5, fats: 1, fiber: 0.9 },
  { name: "Quinoa, cooked", macro: "carbs", tier: "good", household: "cup", householdGrams: 185, calories: 222, protein: 8.1, carbs: 39.4, fats: 3.6, fiber: 5.2 },
  { name: "Rice cake", macro: "carbs", tier: "good", household: "cake", householdGrams: 9, calories: 35, protein: 0.7, carbs: 7.3, fats: 0.3, fiber: 0.4 },
  { name: "Steel cut oats, cooked", macro: "carbs", tier: "good", household: "cup", householdGrams: 234, calories: 166, protein: 6, carbs: 28, fats: 3.6, fiber: 4 },
  { name: "Tortilla", macro: "carbs", tier: "good", household: "tortilla", householdGrams: 49, calories: 140, protein: 4, carbs: 24, fats: 3.5, fiber: 2 },
  { name: "Whole grain bread", macro: "carbs", tier: "good", household: "slice", householdGrams: 32, calories: 81, protein: 4, carbs: 14, fats: 1.1, fiber: 1.9 },
  { name: "Cheese", macro: "fats", tier: "good", household: "ounce", householdGrams: 28, calories: 114, protein: 7, carbs: 0.4, fats: 9.4, fiber: 0 },
  { name: "Half and half", macro: "fats", tier: "good", household: "tablespoon", householdGrams: 15, calories: 20, protein: 0.4, carbs: 0.6, fats: 1.7, fiber: 0 },
  { name: "Mayo", macro: "fats", tier: "good", household: "tablespoon", householdGrams: 14, calories: 94, protein: 0.1, carbs: 0.1, fats: 10.3, fiber: 0 },
  { name: "Sour cream", macro: "fats", tier: "good", household: "2 tablespoons", householdGrams: 30, calories: 59, protein: 0.7, carbs: 1.4, fats: 5.5, fiber: 0 },
  { name: "Unsweetened almond milk", macro: "fats", tier: "good", household: "cup", householdGrams: 240, calories: 30, protein: 1, carbs: 1, fats: 2.5, fiber: 0 },
  { name: "Unsweetened coconut milk", macro: "fats", tier: "good", household: "cup", householdGrams: 240, calories: 45, protein: 0.5, carbs: 1, fats: 4.5, fiber: 0 },
  { name: "Bran", macro: "fiber", tier: "good", household: "1/4 cup", householdGrams: 15, calories: 32, protein: 2.3, carbs: 9.6, fats: 0.6, fiber: 6.4 },
  { name: "Barley, cooked", macro: "fiber", tier: "good", household: "cup", householdGrams: 157, calories: 193, protein: 3.6, carbs: 44.3, fats: 0.7, fiber: 6 },
  { name: "Oatmeal, cooked", macro: "fiber", tier: "good", household: "cup", householdGrams: 234, calories: 166, protein: 5.9, carbs: 28, fats: 3.6, fiber: 4 },
  { name: "Quinoa, cooked", macro: "fiber", tier: "good", household: "cup", householdGrams: 185, calories: 222, protein: 8.1, carbs: 39.4, fats: 3.6, fiber: 5.2 },
  { name: "Lentil pasta, cooked", macro: "fiber", tier: "good", household: "cup", householdGrams: 140, calories: 170, protein: 13, carbs: 32, fats: 1, fiber: 5 },
  { name: "Coconut flour", macro: "fiber", tier: "good", household: "2 tablespoons", householdGrams: 14, calories: 60, protein: 3, carbs: 8, fats: 2, fiber: 5 },
];

export function scaleSuggestion(food: SuggestFood, targetGrams: number) {
  const macroGrams = food[food.macro];
  const grams = macroGrams > 0 ? (Math.max(0, targetGrams) / macroGrams) * food.householdGrams : food.householdGrams;
  const factor = food.householdGrams > 0 ? grams / food.householdGrams : 1;
  const householdQty = food.householdGrams > 0 ? grams / food.householdGrams : 1;
  return {
    grams: Math.round(grams),
    ounces: Math.round((grams / 28.3495) * 10) / 10,
    household: `${Math.round(householdQty * 10) / 10} ${food.household}`,
    calories: Math.round(food.calories * factor),
    protein: Math.round(food.protein * factor * 10) / 10,
    carbs: Math.round(food.carbs * factor * 10) / 10,
    fats: Math.round(food.fats * factor * 10) / 10,
    fiber: Math.round(food.fiber * factor * 10) / 10,
  };
}
