export type ExternalFood = {
  id: string;
  name: string;
  category: string;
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
  source: "open-food-facts";
};

type OffProduct = {
  code?: string;
  product_name?: string;
  product_name_en?: string;
  brands?: string | string[];
  nutriments?: Record<string, number | string | undefined>;
};

const OFF_HEADERS = { "user-agent": "APFWellness/1.0 (studio coaching diary)" };
const OFF_TIMEOUT_MS = 4000;

export async function searchOpenFoodFacts(query: string): Promise<ExternalFood[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const indexed = await fetchOffProducts(indexedSearchUrl(q), "hits");
  if (indexed.length) return indexed;
  return fetchOffProducts(legacySearchUrl(q), "products");
}

function indexedSearchUrl(query: string) {
  const url = new URL("https://search.openfoodfacts.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("page_size", "8");
  return url;
}

function legacySearchUrl(query: string) {
  const url = new URL("https://world.openfoodfacts.org/cgi/search.pl");
  url.searchParams.set("search_terms", query);
  url.searchParams.set("search_simple", "1");
  url.searchParams.set("action", "process");
  url.searchParams.set("json", "1");
  url.searchParams.set("page_size", "8");
  return url;
}

async function fetchOffProducts(url: URL, key: "hits" | "products"): Promise<ExternalFood[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OFF_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: OFF_HEADERS,
      cache: "no-store",
    });
    if (!response.ok) return [];
    const data = (await response.json()) as Record<string, OffProduct[] | undefined>;
    const products = await Promise.all((data[key] ?? []).map(withFullNutriments));
    return products
      .map(toExternalFood)
      .filter((food): food is ExternalFood => food !== null);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function withFullNutriments(product: OffProduct): Promise<OffProduct> {
  const nutrients = product.nutriments ?? {};
  if (!product.code || nutrients.potassium_100g != null || nutrients.calcium_100g != null) return product;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OFF_TIMEOUT_MS);
  try {
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(product.code)}.json?fields=nutriments`,
      { signal: controller.signal, headers: OFF_HEADERS, cache: "no-store" },
    );
    if (!response.ok) return product;
    const data = (await response.json()) as { product?: OffProduct };
    return { ...product, nutriments: { ...nutrients, ...(data.product?.nutriments ?? {}) } };
  } catch {
    return product;
  } finally {
    clearTimeout(timer);
  }
}

function toExternalFood(product: OffProduct): ExternalFood | null {
  const name = product.product_name?.trim() || product.product_name_en?.trim();
  if (!name) return null;
  const nutrients = product.nutriments ?? {};
  const calories = num(nutrients["energy-kcal_100g"] ?? nutrients["energy-kcal"]);
  const protein = num(nutrients.proteins_100g ?? nutrients.proteins);
  const carbs = num(nutrients.carbohydrates_100g ?? nutrients.carbohydrates);
  const fats = num(nutrients.fat_100g ?? nutrients.fat);
  if (calories <= 0 && protein <= 0) return null;
  const brand = brandName(product.brands);
  return {
    id: `off-${product.code || name}`,
    name: brand ? `${name} · ${brand}` : name,
    category: "Open Food Facts",
    serving_qty: 100,
    serving_unit: "g",
    calories,
    protein,
    carbs,
    fats,
    fiber: num(nutrients.fiber_100g ?? nutrients.fiber),
    sodium_mg: milligrams(nutrients.sodium_100g ?? nutrients.sodium, nutrients.salt_100g ?? nutrients.salt),
    sugar: num(nutrients.sugars_100g ?? nutrients.sugars),
    saturated_fat: num(nutrients["saturated-fat_100g"] ?? nutrients["saturated-fat"]),
    cholesterol_mg: milligrams(nutrients.cholesterol_100g ?? nutrients.cholesterol),
    potassium_mg: milligrams(nutrients.potassium_100g ?? nutrients.potassium),
    calcium_mg: milligrams(nutrients.calcium_100g ?? nutrients.calcium),
    iron_mg: milligrams(nutrients.iron_100g ?? nutrients.iron),
    vitamin_d_mcg: micrograms(nutrients["vitamin-d_100g"] ?? nutrients["vitamin-d"]),
    source: "open-food-facts",
  };
}

function brandName(brands: string | string[] | undefined): string {
  const raw = Array.isArray(brands) ? String(brands[0] ?? "") : String(brands ?? "");
  const first = raw.split(",")[0]?.trim() ?? "";
  return first.includes(":") ? first.split(":").slice(1).join(":").trim() : first;
}

function num(value: number | string | undefined): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0;
}

function raw(value: number | string | undefined): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function milligrams(value: number | string | undefined, salt?: number | string | undefined): number {
  const grams = raw(value);
  if (grams > 0) return Math.round(grams * 1000 * 10) / 10;
  const saltGrams = raw(salt);
  return saltGrams > 0 ? Math.round(saltGrams * 400 * 10) / 10 : 0;
}

function micrograms(value: number | string | undefined): number {
  const amount = raw(value);
  if (amount <= 0) return 0;
  return amount < 1 ? Math.round(amount * 1_000_000 * 10) / 10 : Math.round(amount * 10) / 10;
}
