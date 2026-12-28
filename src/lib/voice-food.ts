import { addDays, startOfWeek, studioToday } from "@/lib/dates";
import { MEALS, normalizeMeal, type MealName } from "@/lib/meals";

export type SpokenFoodItem = {
  spoken: string;
  quantity: number;
  unit: string;
  foodQuery: string;
};

export type ParsedVoiceMeal = {
  transcript: string;
  meal: MealName | null;
  day: string | null;
  items: SpokenFoodItem[];
};

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  half: 0.5,
  couple: 2,
};

const MEAL_WORDS: Record<string, MealName> = {
  one: "Meal 1",
  two: "Meal 2",
  three: "Meal 3",
  four: "Meal 4",
  five: "Meal 5",
  six: "Meal 6",
};

const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

const UNITS = [
  "slices",
  "slice",
  "eggs",
  "egg",
  "cups",
  "cup",
  "ounces",
  "ounce",
  "oz",
  "grams",
  "gram",
  "g",
  "servings",
  "serving",
  "pieces",
  "piece",
  "scoops",
  "scoop",
  "tablespoons",
  "tablespoon",
  "tbsp",
  "teaspoons",
  "teaspoon",
  "tsp",
];

const SIZE_WORDS = new Set(["large", "small", "medium", "extra"]);

export function parseVoiceMeal(transcript: string): ParsedVoiceMeal {
  const original = transcript.trim();
  let text = original.toLowerCase().replace(/[^\w\s./-]/g, " ").replace(/\s+/g, " ").trim();
  text = text.replace(/^(please\s+)?(log|add|record|i ate|i had|i just ate)\s+/, "");

  let meal: MealName | null = null;
  const mealMatch = text.match(/\b(?:for\s+)?meal\s*([1-6]|one|two|three|four|five|six)\b/);
  if (mealMatch) {
    meal = MEAL_WORDS[mealMatch[1]] ?? (`Meal ${mealMatch[1]}` as MealName);
    text = text.replace(mealMatch[0], " ");
  } else {
    const legacy = text.match(/\b(?:for\s+)?(breakfast|lunch|dinner|snacks?)\b/);
    if (legacy) {
      meal = normalizeMeal(legacy[1] === "snack" || legacy[1] === "snacks" ? "Snack" : legacy[1][0].toUpperCase() + legacy[1].slice(1));
      text = text.replace(legacy[0], " ");
    }
  }

  let day: string | null = null;
  if (/\btoday\b/.test(text)) {
    day = studioToday();
    text = text.replace(/\btoday\b/g, " ");
  } else if (/\byesterday\b/.test(text)) {
    day = addDays(studioToday(), -1);
    text = text.replace(/\byesterday\b/g, " ");
  } else if (/\btomorrow\b/.test(text)) {
    day = addDays(studioToday(), 1);
    text = text.replace(/\btomorrow\b/g, " ");
  } else {
    const weekday = WEEKDAYS.find((name) => new RegExp(`\\b${name}\\b`).test(text));
    if (weekday) {
      const weekStart = startOfWeek(studioToday());
      day = addDays(weekStart, WEEKDAYS.indexOf(weekday));
      text = text.replace(new RegExp(`\\b${weekday}\\b`, "g"), " ");
    }
  }

  text = text.replace(/\b(for|on|to)\b/g, " ").replace(/\s+/g, " ").trim();
  const chunks = text
    .split(/\s+and\s+|,\s*/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  return {
    transcript: original,
    meal,
    day: day ?? null,
    items: chunks.map(parseSpokenItem).filter((item) => item.foodQuery),
  };
}

export type ParsedVoiceCopy = {
  transcript: string;
  meal: MealName;
  fromDay: string;
  toDay: string;
};

const MONTHS: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

const ORDINAL_WORDS: Record<string, number> = {
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
  seventh: 7,
  eighth: 8,
  ninth: 9,
  tenth: 10,
  eleventh: 11,
  twelfth: 12,
  thirteenth: 13,
  fourteenth: 14,
  fifteenth: 15,
  sixteenth: 16,
  seventeenth: 17,
  eighteenth: 18,
  nineteenth: 19,
  twentieth: 20,
  thirtieth: 30,
};

export function parseVoiceCopy(transcript: string, diaryDay: string): ParsedVoiceCopy | null {
  const original = transcript.trim();
  const text = original
    .toLowerCase()
    .replace(/(\d+)(st|nd|rd|th)\b/g, "$1")
    .replace(/[^\w\s./-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!/\bcopy\b/.test(text)) return null;

  const mealMatch = text.match(/\bmeal\s*([1-6]|one|two|three|four|five|six)\b/);
  if (!mealMatch) return null;
  const meal = MEAL_WORDS[mealMatch[1]] ?? (`Meal ${mealMatch[1]}` as MealName);

  const fromPhrase = text.match(/\bfrom\s+(.+?)(?=\s+to\s+|$)/);
  const toPhrase = text.match(/\bto\s+(.+)$/);
  const fromDay = fromPhrase ? parseSpokenDate(fromPhrase[1], diaryDay) : null;
  const toDay = toPhrase ? parseSpokenDate(toPhrase[1], diaryDay) : null;
  if (fromPhrase && !fromDay) return null;
  if (toPhrase && !toDay) return null;
  if (!fromDay && !toDay) return null;

  return {
    transcript: original,
    meal,
    fromDay: fromDay || diaryDay || studioToday(),
    toDay: toDay || diaryDay || studioToday(),
  };
}

export function parseSpokenDate(phrase: string, diaryDay = studioToday()) {
  const text = phrase
    .toLowerCase()
    .replace(/(\d+)(st|nd|rd|th)\b/g, "$1")
    .replace(/\b(the|of|on)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return null;
  if (/\btoday\b/.test(text)) return studioToday();
  if (/\byesterday\b/.test(text)) return addDays(studioToday(), -1);
  if (/\btomorrow\b/.test(text)) return addDays(studioToday(), 1);

  const iso = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (iso) return iso[1];

  const slash = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (slash) {
    const year = slash[3] ? normalizeYear(slash[3]) : Number((diaryDay || studioToday()).slice(0, 4));
    return isoDate(year, Number(slash[1]), Number(slash[2]));
  }

  const monthName = Object.keys(MONTHS).sort((a, b) => b.length - a.length).find((name) => new RegExp(`\\b${name}\\b`).test(text));
  if (!monthName) return null;
  const after = text.slice(text.indexOf(monthName) + monthName.length).trim();
  const day = spokenDayNumber(after);
  if (!day) return null;
  const yearMatch = after.match(/\b(20\d{2})\b/);
  const year = yearMatch ? Number(yearMatch[1]) : Number((diaryDay || studioToday()).slice(0, 4));
  return isoDate(year, MONTHS[monthName], day);
}

function spokenDayNumber(text: string) {
  const numeric = text.match(/\b(\d{1,2})\b/);
  if (numeric) return Number(numeric[1]);
  const words = text.split(" ").filter(Boolean);
  if (words[0] === "twenty" && words[1] && ORDINAL_WORDS[words[1]]) return 20 + ORDINAL_WORDS[words[1]];
  if (words[0] === "thirty" && words[1] === "first") return 31;
  if (words[0] && ORDINAL_WORDS[words[0]]) return ORDINAL_WORDS[words[0]];
  if (words[0] && NUMBER_WORDS[words[0]]) return NUMBER_WORDS[words[0]];
  return null;
}

function normalizeYear(value: string) {
  const year = Number(value);
  return year < 100 ? 2000 + year : year;
}

function isoDate(year: number, month: number, day: number) {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const check = new Date(`${iso}T12:00:00Z`);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day) return null;
  return iso;
}

export function resolvedVoiceDay(parsed: ParsedVoiceMeal, fallbackDay: string) {
  return parsed.day || fallbackDay || studioToday();
}

export function resolvedVoiceMeal(parsed: ParsedVoiceMeal, fallbackMeal: MealName = "Meal 1") {
  return parsed.meal && (MEALS as readonly string[]).includes(parsed.meal) ? parsed.meal : fallbackMeal;
}

function parseSpokenItem(chunk: string): SpokenFoodItem {
  const words = chunk.split(" ").filter(Boolean);
  let quantity = 1;
  let unit = "";
  let index = 0;

  const numeric = words[0]?.match(/^(\d+(?:\.\d+)?|\d+\/\d+)$/);
  if (numeric) {
    quantity = numeric[1].includes("/")
      ? Number(numeric[1].split("/")[0]) / Number(numeric[1].split("/")[1])
      : Number(numeric[1]);
    index = 1;
  } else if (words[0] && NUMBER_WORDS[words[0]] !== undefined) {
    quantity = NUMBER_WORDS[words[0]];
    index = 1;
  }

  if (words[index] && UNITS.includes(words[index])) {
    unit = singularUnit(words[index]);
    index += 1;
    if (words[index] === "of") index += 1;
  }

  const foodWords = words.slice(index);
  if (!unit && foodWords.length) {
    const last = foodWords[foodWords.length - 1];
    if (UNITS.includes(last) && foodWords.length === 1) unit = singularUnit(last);
  }

  return {
    spoken: chunk,
    quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
    unit,
    foodQuery: foodWords.join(" ").trim(),
  };
}

export function foodSearchQueries(foodQuery: string) {
  const cleaned = foodQuery.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const words = cleaned.split(" ").filter(Boolean);
  const withoutSize = words.filter((word) => !SIZE_WORDS.has(word));
  const singular = withoutSize.map(singularWord);
  const queries = [
    cleaned,
    withoutSize.join(" "),
    singular.join(" "),
    singular[singular.length - 1] ?? "",
  ];
  return [...new Set(queries.filter((query) => query.length >= 2))];
}

export function scoreFoodName(query: string, foodName: string) {
  const name = foodName.toLowerCase().replace(/[^a-z0-9\s]/g, " ");
  const nameTokens = name.split(/\s+/).filter(Boolean).map(singularWord);
  const wanted = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map(singularWord);
  if (!wanted.length) return 0;
  const normalizedName = nameTokens.join(" ");
  const normalizedQuery = wanted.join(" ");
  if (normalizedName === normalizedQuery) return 100;
  if (normalizedName.includes(normalizedQuery) || normalizedQuery.includes(normalizedName)) return 88;
  const hits = wanted.filter((token) => nameTokens.includes(token) || normalizedName.includes(token));
  if (hits.length === wanted.length) return 78;
  if (hits.length === 0) return 0;
  return Math.round((hits.length / wanted.length) * 60);
}

export function spokenServings(quantity: number, unit: string, food: { serving_qty?: number; serving_unit?: string }) {
  const servingQty = Number(food.serving_qty) || 1;
  const servingUnit = singularUnit(String(food.serving_unit || "serving").toLowerCase());
  const spokenUnit = singularUnit(unit);
  if (!spokenUnit || spokenUnit === "serving" || spokenUnit === servingUnit) {
    return Math.round((quantity / servingQty) * 100) / 100;
  }
  return quantity;
}

function singularUnit(unit: string) {
  const value = unit.toLowerCase();
  if (value === "slices") return "slice";
  if (value === "eggs") return "egg";
  if (value === "cups") return "cup";
  if (value === "ounces" || value === "ounce") return "oz";
  if (value === "grams" || value === "gram") return "g";
  if (value === "servings") return "serving";
  if (value === "pieces") return "piece";
  if (value === "scoops") return "scoop";
  if (value === "tablespoons" || value === "tablespoon") return "tbsp";
  if (value === "teaspoons" || value === "teaspoon") return "tsp";
  return value;
}

function singularWord(word: string) {
  if (word === "large" || word === "small" || word === "medium") return word;
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("ses") && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) return word.slice(0, -1);
  return word;
}

