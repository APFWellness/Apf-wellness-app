export type SuggestMacro = "protein" | "carbs" | "fats" | "fiber";

export type SuggestFood = {
  name: string;
  macro: SuggestMacro;
  household: string;
  householdGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
};

export const SUGGEST_FOODS: SuggestFood[] = [
  { name: "Chicken breast, cooked", macro: "protein", household: "palm-size piece", householdGrams: 100, calories: 165, protein: 31, carbs: 0, fats: 3.6, fiber: 0 },
  { name: "Nonfat Greek yogurt", macro: "protein", household: "cup", householdGrams: 245, calories: 146, protein: 25, carbs: 9, fats: 0.4, fiber: 0 },
  { name: "Egg whites", macro: "protein", household: "cup", householdGrams: 243, calories: 126, protein: 26, carbs: 1.8, fats: 0.2, fiber: 0 },
  { name: "Cottage cheese, low-fat", macro: "protein", household: "cup", householdGrams: 226, calories: 163, protein: 28, carbs: 6, fats: 2.3, fiber: 0 },
  { name: "Tuna in water", macro: "protein", household: "can", householdGrams: 142, calories: 191, protein: 42, carbs: 0, fats: 1.4, fiber: 0 },
  { name: "Turkey breast, cooked", macro: "protein", household: "palm-size piece", householdGrams: 100, calories: 135, protein: 30, carbs: 0, fats: 1, fiber: 0 },
  { name: "Cooked white rice", macro: "carbs", household: "cup", householdGrams: 158, calories: 205, protein: 4.3, carbs: 45, fats: 0.4, fiber: 0.6 },
  { name: "Banana", macro: "carbs", household: "medium banana", householdGrams: 118, calories: 105, protein: 1.3, carbs: 27, fats: 0.4, fiber: 3.1 },
  { name: "Oatmeal, cooked", macro: "carbs", household: "cup", householdGrams: 234, calories: 166, protein: 5.9, carbs: 28, fats: 3.6, fiber: 4 },
  { name: "Sweet potato, baked", macro: "carbs", household: "medium potato", householdGrams: 114, calories: 103, protein: 2.3, carbs: 24, fats: 0.1, fiber: 3.8 },
  { name: "Apple", macro: "carbs", household: "medium apple", householdGrams: 182, calories: 95, protein: 0.5, carbs: 25, fats: 0.3, fiber: 4.4 },
  { name: "Whole wheat bread", macro: "carbs", household: "slice", householdGrams: 32, calories: 81, protein: 4, carbs: 14, fats: 1.1, fiber: 1.9 },
  { name: "Avocado", macro: "fats", household: "half avocado", householdGrams: 68, calories: 114, protein: 1.3, carbs: 6, fats: 10.5, fiber: 4.6 },
  { name: "Almonds", macro: "fats", household: "small handful", householdGrams: 28, calories: 164, protein: 6, carbs: 6, fats: 14, fiber: 3.5 },
  { name: "Olive oil", macro: "fats", household: "tablespoon", householdGrams: 14, calories: 119, protein: 0, carbs: 0, fats: 13.5, fiber: 0 },
  { name: "Natural peanut butter", macro: "fats", household: "tablespoon", householdGrams: 16, calories: 94, protein: 4, carbs: 3, fats: 8, fiber: 1 },
  { name: "Walnuts", macro: "fats", household: "small handful", householdGrams: 28, calories: 185, protein: 4.3, carbs: 3.9, fats: 18.5, fiber: 1.9 },
  { name: "Chia seeds", macro: "fats", household: "tablespoon", householdGrams: 12, calories: 58, protein: 2, carbs: 5, fats: 3.7, fiber: 4.1 },
  { name: "Black beans, cooked", macro: "fiber", household: "cup", householdGrams: 172, calories: 227, protein: 15, carbs: 41, fats: 0.9, fiber: 15 },
  { name: "Lentils, cooked", macro: "fiber", household: "cup", householdGrams: 198, calories: 230, protein: 18, carbs: 40, fats: 0.8, fiber: 15.6 },
  { name: "Broccoli, cooked", macro: "fiber", household: "cup", householdGrams: 156, calories: 55, protein: 3.7, carbs: 11, fats: 0.6, fiber: 5.1 },
  { name: "Raspberries", macro: "fiber", household: "cup", householdGrams: 123, calories: 64, protein: 1.5, carbs: 15, fats: 0.8, fiber: 8 },
  { name: "Pear", macro: "fiber", household: "medium pear", householdGrams: 178, calories: 101, protein: 0.6, carbs: 27, fats: 0.2, fiber: 5.5 },
  { name: "Chia pudding base", macro: "fiber", household: "2 tablespoons chia", householdGrams: 24, calories: 116, protein: 4, carbs: 10, fats: 7.4, fiber: 8.2 },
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
