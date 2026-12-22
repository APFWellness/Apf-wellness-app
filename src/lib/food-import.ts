import { assertSafePublicUrl, UnsafeUrlError } from "@/lib/ssrf";

export type ImportedFood = {
  name: string;
  serving_qty: number;
  serving_unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  sodium_mg: number;
  sugar: number;
  saturated_fat: number;
  cholesterol_mg: number;
  potassium_mg: number;
  calcium_mg: number;
  iron_mg: number;
  vitamin_d_mcg: number;
  source_url: string;
};

const FETCH_TIMEOUT_MS = 5000;
const MAX_BYTES = 1_000_000;
const MAX_REDIRECTS = 3;

function emptyFood(sourceUrl: string): ImportedFood {
  return {
    name: "",
    serving_qty: 1,
    serving_unit: "serving",
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
    fiber: 0,
    sodium_mg: 0,
    sugar: 0,
    saturated_fat: 0,
    cholesterol_mg: 0,
    potassium_mg: 0,
    calcium_mg: 0,
    iron_mg: 0,
    vitamin_d_mcg: 0,
    source_url: sourceUrl,
  };
}

function clip(value: string, max: number) {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function numberFrom(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const match = value.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
    if (match) return Number(match[0]);
  }
  if (value && typeof value === "object") {
    const row = value as Record<string, unknown>;
    return numberFrom(row.value ?? row.amount ?? row.minValue);
  }
  return 0;
}

function textFrom(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (value && typeof value === "object") {
    const row = value as Record<string, unknown>;
    return textFrom(row.name ?? row.value ?? row["@value"]);
  }
  return "";
}

function decodeEntities(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function metaContent(html: string, key: string) {
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`, "i"),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decodeEntities(match[1]);
  }
  return "";
}

function pageTitle(html: string) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match?.[1] ? decodeEntities(match[1].replace(/<[^>]+>/g, "")) : "";
}

function walkJson(node: unknown, visit: (row: Record<string, unknown>) => void) {
  if (!node) return;
  if (Array.isArray(node)) {
    for (const item of node) walkJson(item, visit);
    return;
  }
  if (typeof node !== "object") return;
  const row = node as Record<string, unknown>;
  visit(row);
  for (const value of Object.values(row)) walkJson(value, visit);
}

function typesOf(row: Record<string, unknown>): string[] {
  const raw = row["@type"];
  if (typeof raw === "string") return [raw.toLowerCase()];
  if (Array.isArray(raw)) return raw.map((item) => String(item).toLowerCase());
  return [];
}

function applyNutrition(food: ImportedFood, nutrition: Record<string, unknown>) {
  if (!food.calories) food.calories = numberFrom(nutrition.calories);
  if (!food.protein) food.protein = numberFrom(nutrition.proteinContent ?? nutrition.protein);
  if (!food.carbs) food.carbs = numberFrom(nutrition.carbohydrateContent ?? nutrition.carbohydrates ?? nutrition.carbs);
  if (!food.fats) food.fats = numberFrom(nutrition.fatContent ?? nutrition.fat);
  if (!food.fiber) food.fiber = numberFrom(nutrition.fiberContent ?? nutrition.fiber);
  if (!food.sodium_mg) food.sodium_mg = numberFrom(nutrition.sodiumContent ?? nutrition.sodium);
  if (!food.sugar) food.sugar = numberFrom(nutrition.sugarContent ?? nutrition.sugar);
  if (!food.saturated_fat) food.saturated_fat = numberFrom(nutrition.saturatedFatContent ?? nutrition.saturatedFat);
  if (!food.cholesterol_mg) food.cholesterol_mg = numberFrom(nutrition.cholesterolContent ?? nutrition.cholesterol);
  const serving = textFrom(nutrition.servingSize);
  if (serving && food.serving_unit === "serving" && food.serving_qty === 1) {
    const qty = numberFrom(serving);
    const unit = serving.replace(/[\d.,\s]+/, "").trim();
    if (qty > 0) food.serving_qty = qty;
    if (unit) food.serving_unit = clip(unit, 40);
  }
}

function labeledNumber(text: string, labels: string[]) {
  for (const label of labels) {
    const pattern = new RegExp(`(?:^|[^a-z])(?<!saturated )(?<!trans )${label}\\s*[:\\-]?\\s*(\\d+(?:\\.\\d+)?)\\s*(?:kcal|kj|g|mg|mcg)?`, "i");
    const match = text.match(pattern);
    if (match) return Number(match[1]);
  }
  return 0;
}

function nutritionWindow(text: string) {
  const lower = text.toLowerCase();
  const preferred = ["as sold for 100", "nutrition facts (detailed", "amount per serving"];
  for (const marker of preferred) {
    const index = lower.indexOf(marker);
    if (index >= 0) return text.slice(index, index + 1800);
  }
  const kcal = lower.search(/\d+(?:\.\d+)?\s*kcal/);
  if (kcal >= 0) return text.slice(Math.max(0, kcal - 80), kcal + 1200);
  const facts = lower.lastIndexOf("nutrition facts");
  return facts >= 0 ? text.slice(facts, facts + 1800) : text;
}

export function parseFoodHtml(html: string, sourceUrl: string): ImportedFood {
  const food = emptyFood(sourceUrl);
  const scripts = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script[1] ?? "") as unknown;
      walkJson(parsed, (row) => {
        const types = typesOf(row);
        if (!food.name && (types.includes("recipe") || types.includes("product") || types.includes("nutritioninformation"))) {
          food.name = clip(textFrom(row.name), 120);
        }
        if (types.includes("nutritioninformation") || row.nutrition) {
          const nutrition = (row.nutrition && typeof row.nutrition === "object" ? row.nutrition : row) as Record<string, unknown>;
          applyNutrition(food, nutrition);
        }
      });
    } catch {
      // Ignore broken JSON-LD blocks and keep scanning the page.
    }
  }
  if (!food.name) food.name = clip(metaContent(html, "og:title") || pageTitle(html), 120);
  const text = decodeEntities(html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " "));
  const facts = nutritionWindow(text);
  if (!food.calories) {
    const kcal = facts.match(/(\d+(?:\.\d+)?)\s*kcal/i) || text.match(/(\d+(?:\.\d+)?)\s*kcal/i);
    food.calories = kcal ? Number(kcal[1]) : labeledNumber(facts, ["calories"]);
  }
  if (!food.protein) food.protein = labeledNumber(facts, ["proteins", "protein"]);
  if (!food.carbs) food.carbs = labeledNumber(facts, ["total carbohydrate", "carbohydrates", "carbohydrate", "carbs"]);
  if (!food.fats) food.fats = labeledNumber(facts, ["total fat", "fat"]);
  if (!food.fiber) food.fiber = labeledNumber(facts, ["dietary fiber", "fiber"]);
  if (!food.sodium_mg) {
    const sodium = labeledNumber(facts, ["sodium"]);
    food.sodium_mg = /sodium[^.]{0,12}g\b/i.test(facts) && sodium > 0 && sodium < 5 ? Math.round(sodium * 1000) : sodium;
  }
  if (!food.sugar) food.sugar = labeledNumber(facts, ["total sugars", "sugars"]);
  if (!food.saturated_fat) {
    const sat = facts.match(/saturated fat\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*g/i);
    food.saturated_fat = sat ? Number(sat[1]) : 0;
  }
  if (!food.cholesterol_mg) food.cholesterol_mg = labeledNumber(facts, ["cholesterol"]);
  const serving = facts.match(/serving size\s*[:\-]?\s*([^\n.]{1,40})/i) || facts.match(/per serving\s*\(([^)]+)\)/i);
  if (serving?.[1] && food.serving_unit === "serving") {
    const qty = numberFrom(serving[1]);
    const unit = serving[1].replace(/[\d.,\s]+/, "").trim();
    if (qty > 0) food.serving_qty = qty;
    if (unit) food.serving_unit = clip(unit, 40);
  }
  food.name = clip(food.name, 120);
  return food;
}

async function readLimited(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error("That page is too large to import");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))).toString("utf8");
}

export async function fetchPublicFoodPage(rawUrl: string): Promise<{ url: string; html: string }> {
  let current = await assertSafePublicUrl(rawUrl);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(current, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
          "user-agent": "APFWellness/1.0 (studio food import)",
        },
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) throw new Error("That page redirected without a destination");
        current = await assertSafePublicUrl(new URL(location, current).toString());
        continue;
      }
      if (!response.ok) throw new Error("That page could not be fetched");
      const html = await readLimited(response);
      return { url: current.toString(), html };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("That page redirected too many times");
}

export async function importFoodFromUrl(rawUrl: string): Promise<{
  ok: boolean;
  message: string;
  food: ImportedFood;
}> {
  const source = rawUrl.trim().slice(0, 2000);
  try {
    const page = await fetchPublicFoodPage(source);
    const food = parseFoodHtml(page.html, page.url);
    const found = Boolean(food.calories || food.protein || food.carbs || food.fats || food.fiber || food.sodium_mg);
    return {
      ok: found,
      message: found
        ? "Review the imported nutrition facts, then save."
        : "The page loaded, but nutrition facts were not found. Enter them yourself.",
      food,
    };
  } catch (error) {
    if (error instanceof UnsafeUrlError) throw error;
    return {
      ok: false,
      message: "That site blocked automated fetching or did not return nutrition facts. Enter the food yourself.",
      food: emptyFood(source),
    };
  }
}
