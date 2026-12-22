"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { ClientMacroPanel, CoachMacroControls } from "@/components/macro-controls";
import { MICRO_FIELDS, readMicros, scaleMicros, type MicroField } from "@/lib/micros";

const MEALS = ["Breakfast", "Lunch", "Dinner", "Snacks"] as const;
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type DayTarget = {
  weekday: number;
  day_type: string;
  calorie_target: number;
  protein_target: number;
  carb_target: number;
  fat_target: number;
  fiber_target?: number;
};

type Log = {
  id: string;
  meal_type: string;
  food_name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  serving_qty: number;
  serving_unit: string;
  servings: number;
  fiber?: number;
  sodium_mg?: number;
  sugar?: number;
  saturated_fat?: number;
  cholesterol_mg?: number;
  potassium_mg?: number;
  calcium_mg?: number;
  iron_mg?: number;
  vitamin_d_mcg?: number;
};

type FoodHit = {
  id?: string;
  food_name?: string;
  name?: string;
  category?: string;
  serving_qty?: number;
  serving_unit?: string;
  servings?: number;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber?: number;
  sodium_mg?: number;
  sugar?: number;
  saturated_fat?: number;
  cholesterol_mg?: number;
  potassium_mg?: number;
  calcium_mg?: number;
  iron_mg?: number;
  vitamin_d_mcg?: number;
  source?: string;
};

type DiaryPayload = {
  client: {
    id: string;
    name: string;
    water_target_oz: number;
    nutrition_notes: string;
    can_edit_own_macros?: boolean;
    sodium_limit_mg?: number;
    sugar_limit_g?: number | null;
    saturated_fat_limit_g?: number | null;
    cholesterol_limit_mg?: number | null;
    potassium_goal_mg?: number | null;
    calcium_goal_mg?: number | null;
    iron_goal_mg?: number | null;
    vitamin_d_goal_mcg?: number | null;
  };
  pending_macro_request?: {
    id: string;
    request_type: "permission" | "targets";
    requested_note: string;
    requested_targets_json: { days?: DayTarget[] } | null;
    status: string;
  } | null;
  day: string;
  weekday: number;
  day_target: DayTarget;
  training_weekdays: number[];
  logs: Log[];
  recent: FoodHit[];
  frequent: FoodHit[];
  water_oz: number;
  day_note: string;
};

export function NutritionDiary({
  clientId,
  mode,
}: {
  clientId: string;
  mode: "client" | "coach";
}) {
  const [day, setDay] = useState("");
  const [data, setData] = useState<DiaryPayload | null>(null);
  const [meal, setMeal] = useState<(typeof MEALS)[number] | null>(null);
  const [error, setError] = useState("");

  async function load(nextDay = day) {
    const query = new URLSearchParams({ clientId });
    if (nextDay) query.set("date", nextDay);
    const payload = await api<DiaryPayload>(`/api/nutrition?${query.toString()}`);
    setData(payload);
    setDay(payload.day);
  }

  useEffect(() => {
    void load("").catch((err: Error) => setError(err.message));
  }, [clientId]);

  const totals = useMemo(() => sumLogs(data?.logs ?? []), [data]);

  if (!data) return <p>{error || "Loading diary…"}</p>;

  const diary = data;
  const target = diary.day_target;
  const remaining = Math.round(target.calorie_target - totals.calories);
  const weekdayLabel = WEEKDAYS[(diary.weekday || 1) - 1];

  async function shift(days: number) {
    const next = shiftDate(diary.day, days);
    await load(next);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button className="btn btn-ghost" onClick={() => void shift(-1)}>Prev</button>
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{weekdayLabel}</p>
          <h1 className="display text-3xl">{mode === "coach" ? data.client.name : "Diary"}</h1>
          <p className="text-sm font-bold text-[#9a5b12]">{target.day_type} Target</p>
        </div>
        <button className="btn btn-ghost" onClick={() => void shift(1)}>Next</button>
      </div>

      <section className="card p-4">
        <p className="text-center text-xs font-bold uppercase tracking-[0.16em] text-muted">Calories remaining</p>
        <div className="mt-3 grid grid-cols-3 items-end text-center">
          <Eq label="Goal" value={target.calorie_target} />
          <Eq label="Food" value={Math.round(totals.calories)} />
          <Eq label="Remaining" value={remaining} emphasize />
        </div>
        <p className="mt-2 text-center text-sm text-muted">
          {target.calorie_target} − {Math.round(totals.calories)} = {remaining}
        </p>
        <div className="mt-4 space-y-3">
          <MacroBar label="Protein" value={totals.protein} target={target.protein_target} />
          <MacroBar label="Carbs" value={totals.carbs} target={target.carb_target} />
          <MacroBar label="Fat" value={totals.fats} target={target.fat_target} />
          <MacroBar label="Fiber" value={totals.fiber} target={target.fiber_target ?? 25} />
        </div>
      </section>

      <MicrosSection client={diary.client} totals={totals} mode={mode} clientId={clientId} onSaved={() => void load(diary.day)} />

      {mode === "client" && (
        <div className="grid grid-cols-2 gap-2">
          <button
            className="btn btn-ghost"
            onClick={() =>
              void api("/api/nutrition/copy-day", {
                method: "POST",
                body: JSON.stringify({ client_id: clientId, to_day: data.day }),
              }).then(() => load(data.day))
            }
          >
            Copy previous day
          </button>
          <button
            className="btn btn-ghost"
            onClick={() =>
              void api("/api/nutrition/copy-meal", {
                method: "POST",
                body: JSON.stringify({ client_id: clientId, to_day: data.day, meal_type: "Breakfast" }),
              }).then(() => load(data.day))
            }
          >
            Copy breakfast
          </button>
        </div>
      )}

      {MEALS.map((mealName) => {
        const rows = data.logs.filter((log) => log.meal_type === mealName);
        const mealTotals = sumLogs(rows);
        return (
          <section key={mealName} className="card overflow-hidden">
            <div className="flex items-center justify-between bg-cream px-4 py-3">
              <h2 className="display text-2xl">{mealName}</h2>
              <p className="text-sm font-bold">{Math.round(mealTotals.calories)} kcal</p>
            </div>
            <p className="px-4 pt-2 text-xs text-muted">
              {Math.round(mealTotals.protein)}p · {Math.round(mealTotals.carbs)}c · {Math.round(mealTotals.fats)}f
            </p>
            <div className="divide-y divide-line">
              {rows.map((log) => (
                <div key={log.id} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="font-bold">{log.food_name}</p>
                    <p className="text-sm text-muted">
                      {servingLabel(log.servings, log.serving_qty, log.serving_unit)} · {Math.round(log.calories)} kcal · {Math.round(log.protein)}p · {Math.round(log.carbs)}c · {Math.round(log.fats)}f
                    </p>
                  </div>
                  {mode === "client" && (
                    <button className="tap px-2 text-sm font-bold" onClick={() => void api(`/api/nutrition/${log.id}`, { method: "DELETE" }).then(() => load(data.day))}>
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
            {mode === "client" && (
              <div className="flex gap-2 p-3">
                <button className="btn btn-primary flex-1" onClick={() => setMeal(mealName)}>+ Add Food</button>
                <button
                  className="btn btn-ghost"
                  onClick={() =>
                    void api("/api/nutrition/copy-meal", {
                      method: "POST",
                      body: JSON.stringify({ client_id: clientId, to_day: data.day, meal_type: mealName }),
                    }).then(() => load(data.day))
                  }
                >
                  Copy meal
                </button>
              </div>
            )}
          </section>
        );
      })}

      <section className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="display text-2xl">Water</h2>
          <p className="font-bold">{data.client.water_target_oz ? `${Math.round(data.water_oz)} / ${data.client.water_target_oz} oz` : `${Math.round(data.water_oz)} oz`}</p>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-cream">
          <div
            className="h-full rounded-full bg-[#7eb6d9]"
            style={{ width: `${data.client.water_target_oz ? Math.min(100, (data.water_oz / data.client.water_target_oz) * 100) : 0}%` }}
          />
        </div>
        {mode === "client" && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[8, 16, 24].map((oz) => (
              <button
                key={oz}
                className="btn btn-ghost"
                onClick={() =>
                  void api("/api/water", {
                    method: "POST",
                    body: JSON.stringify({ client_id: clientId, logged_on: data.day, ounces: data.water_oz + oz }),
                  }).then(() => load(data.day))
                }
              >
                +{oz} oz
              </button>
            ))}
          </div>
        )}
      </section>

      {(data.day_note || data.client.nutrition_notes) && mode === "client" && (
        <section className="card p-4">
          <h2 className="display text-2xl">Coach notes</h2>
          {data.client.nutrition_notes && <p className="mt-2 text-sm">{data.client.nutrition_notes}</p>}
          {data.day_note && <p className="mt-2 text-sm text-muted">{data.day_note}</p>}
        </section>
      )}

      {mode === "client" && (
        <ClientMacroPanel
          clientId={clientId}
          canEdit={Boolean(diary.client.can_edit_own_macros)}
          pending={diary.pending_macro_request ?? null}
          onSaved={() => void load(diary.day)}
        />
      )}

      {mode === "coach" && (
        <CoachMacroControls clientId={clientId} onSaved={() => void load(diary.day)} />
      )}

      {mode === "coach" && (
        <CoachNutritionTools
          clientId={clientId}
          day={data.day}
          note={data.day_note}
          standing={data.client.nutrition_notes}
          trainingWeekdays={data.training_weekdays ?? [1, 2, 4, 5]}
          onSaved={() => load(data.day)}
        />
      )}

      {meal && (
        <AddFoodModal
          clientId={clientId}
          day={data.day}
          meal={meal}
          recent={data.recent}
          frequent={data.frequent}
          onClose={() => setMeal(null)}
          onAdded={() => {
            setMeal(null);
            void load(data.day);
          }}
        />
      )}
    </div>
  );
}

function CoachNutritionTools({
  clientId,
  day,
  note,
  standing,
  trainingWeekdays,
  onSaved,
}: {
  clientId: string;
  day: string;
  note: string;
  standing: string;
  trainingWeekdays: number[];
  onSaved: () => void;
}) {
  const [days, setDays] = useState<DayTarget[]>([]);
  const [dayNote, setDayNote] = useState(note);
  const [standingNote, setStandingNote] = useState(standing);
  const [fromDay, setFromDay] = useState(1);

  function applyPreset(trainingDays: number[]) {
    const monday = days.find((row) => row.weekday === 1);
    void api<DayTarget[]>("/api/day-targets/preset", {
      method: "POST",
      body: JSON.stringify({
        client_id: clientId,
        training_days: trainingDays,
        training: monday ?? { calorie_target: 1800, protein_target: 130, carb_target: 160, fat_target: 55 },
        rest: {
          calorie_target: Math.max((monday?.calorie_target ?? 1800) - 200, 1200),
          protein_target: monday?.protein_target ?? 130,
          carb_target: Math.max((monday?.carb_target ?? 160) - 40, 60),
          fat_target: monday?.fat_target ?? 55,
        },
      }),
    }).then((rows) => {
      setDays(rows);
      onSaved();
    });
  }

  useEffect(() => {
    setDayNote(note);
    setStandingNote(standing);
    void api<DayTarget[]>(`/api/day-targets?clientId=${clientId}`).then(setDays);
  }, [clientId, note, standing]);

  function updateDay(weekday: number, patch: Partial<DayTarget>) {
    setDays((current) => current.map((row) => (row.weekday === weekday ? { ...row, ...patch } : row)));
  }

  return (
    <div className="space-y-4">
      <section className="card space-y-3 p-4">
        <h2 className="display text-2xl">Mon–Sun targets</h2>
        <p className="text-sm text-muted">Set training, rest, or custom calories and macros for each day.</p>
        <div className="flex flex-wrap gap-2">
          <select className="field max-w-40" value={fromDay} onChange={(e) => setFromDay(Number(e.target.value))}>
            {WEEKDAYS.map((label, i) => (
              <option key={label} value={i + 1}>{label}</option>
            ))}
          </select>
          <button
            className="btn btn-ghost"
            onClick={() =>
              void api<DayTarget[]>("/api/day-targets/copy", {
                method: "POST",
                body: JSON.stringify({ client_id: clientId, from_weekday: fromDay }),
              }).then((rows) => {
                setDays(rows);
                onSaved();
              })
            }
          >
            Copy to all days
          </button>
          <button className="btn btn-blush" onClick={() => applyPreset(trainingWeekdays)}>
            Training / Rest helper
          </button>
          <button className="btn btn-ghost" onClick={() => applyPreset([1, 2, 4, 5])}>
            4-day split
          </button>
          <button className="btn btn-ghost" onClick={() => applyPreset([1, 2, 3, 4, 5])}>
            5-day split
          </button>
        </div>
        <p className="text-xs text-muted">
          Helper uses Monday as the training template, then sets rest days 200 kcal and 40g carbs lower.
          Program days: {trainingWeekdays.map((weekday) => WEEKDAYS[weekday - 1].slice(0, 3)).join(", ")}.
        </p>
        <div className="space-y-3">
          {days.map((row) => (
            <div key={row.weekday} className="rounded-2xl bg-cream p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="font-bold">{WEEKDAYS[row.weekday - 1]}</p>
                <select className="field max-w-40" value={row.day_type} onChange={(e) => updateDay(row.weekday, { day_type: e.target.value })}>
                  <option>Training Day</option>
                  <option>Rest Day</option>
                  <option>Custom</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <label className="text-xs font-bold text-muted">Calories
                  <input className="field mt-1" type="number" value={row.calorie_target} onChange={(e) => updateDay(row.weekday, { calorie_target: Number(e.target.value) })} />
                </label>
                <label className="text-xs font-bold text-muted">Protein
                  <input className="field mt-1" type="number" value={row.protein_target} onChange={(e) => updateDay(row.weekday, { protein_target: Number(e.target.value) })} />
                </label>
                <label className="text-xs font-bold text-muted">Carbs
                  <input className="field mt-1" type="number" value={row.carb_target} onChange={(e) => updateDay(row.weekday, { carb_target: Number(e.target.value) })} />
                </label>
                <label className="text-xs font-bold text-muted">Fat
                  <input className="field mt-1" type="number" value={row.fat_target} onChange={(e) => updateDay(row.weekday, { fat_target: Number(e.target.value) })} />
                </label>
                <label className="text-xs font-bold text-muted">Fiber
                  <input className="field mt-1" type="number" value={row.fiber_target ?? 25} onChange={(e) => updateDay(row.weekday, { fiber_target: Number(e.target.value) })} />
                </label>
              </div>
            </div>
          ))}
        </div>
        <button
          className="btn btn-primary"
          onClick={() =>
            void api("/api/day-targets", {
              method: "POST",
              body: JSON.stringify({ client_id: clientId, days }),
            }).then(onSaved)
          }
        >
          Save weekly targets
        </button>
      </section>
      <section className="card space-y-3 p-4">
        <h2 className="display text-2xl">Nutrition notes</h2>
        <textarea className="field min-h-20" value={standingNote} onChange={(e) => setStandingNote(e.target.value)} placeholder="Standing nutrition notes" />
        <textarea className="field min-h-20" value={dayNote} onChange={(e) => setDayNote(e.target.value)} placeholder="Notes for this day" />
        <button
          className="btn btn-blush"
          onClick={() =>
            void Promise.all([
              api(`/api/clients/${clientId}`, { method: "PATCH", body: JSON.stringify({ nutrition_notes: standingNote }) }),
              api("/api/nutrition-notes", { method: "POST", body: JSON.stringify({ client_id: clientId, logged_on: day, body: dayNote }) }),
            ]).then(onSaved)
          }
        >
          Save nutrition notes
        </button>
      </section>
    </div>
  );
}

function AddFoodModal({
  clientId,
  day,
  meal,
  recent,
  frequent,
  onClose,
  onAdded,
}: {
  clientId: string;
  day: string;
  meal: string;
  recent: FoodHit[];
  frequent: FoodHit[];
  onClose: () => void;
  onAdded: () => void;
}) {
  const [tab, setTab] = useState<"search" | "recent" | "frequent" | "quick">("search");
  const [query, setQuery] = useState("");
  const [local, setLocal] = useState<FoodHit[]>([]);
  const [external, setExternal] = useState<FoodHit[]>([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [selected, setSelected] = useState<FoodHit | null>(null);
  const [servings, setServings] = useState("1");
  const [quick, setQuick] = useState({
    name: "",
    calories: "",
    protein: "",
    carbs: "",
    fats: "",
    fiber: "",
    sodium_mg: "",
    sugar: "",
    saturated_fat: "",
    cholesterol_mg: "",
    potassium_mg: "",
    calcium_mg: "",
    iron_mg: "",
    vitamin_d_mcg: "",
  });

  useEffect(() => {
    const handle = setTimeout(() => {
      void api<FoodHit[]>(`/api/food-library?q=${encodeURIComponent(query)}`).then(setLocal);
      if (query.trim().length >= 2) {
        setSearchingRemote(true);
        void api<{ foods: FoodHit[] }>(`/api/food-search?q=${encodeURIComponent(query)}`)
          .then((result) => setExternal(result.foods))
          .catch(() => setExternal([]))
          .finally(() => setSearchingRemote(false));
      } else {
        setExternal([]);
        setSearchingRemote(false);
      }
    }, 120);
    return () => clearTimeout(handle);
  }, [query]);

  const multiplier = Number(servings) || 0;
  const baseServings = selected?.servings && selected.food_name ? selected.servings : 1;
  const scaled = selected
    ? {
        calories: round1((Number(selected.calories) / baseServings) * multiplier),
        protein: round1((Number(selected.protein) / baseServings) * multiplier),
        carbs: round1((Number(selected.carbs) / baseServings) * multiplier),
        fats: round1((Number(selected.fats) / baseServings) * multiplier),
        ...scaleMicros(selected as unknown as Record<string, unknown>, multiplier, baseServings),
      }
    : null;

  async function addSelected() {
    if (!selected || !scaled) return;
    await api("/api/nutrition", {
      method: "POST",
      body: JSON.stringify({
        client_id: clientId,
        logged_on: day,
        meal_type: meal,
        food_name: selected.name || selected.food_name,
        food_id: selected.id && !String(selected.id).startsWith("off-") ? selected.id : null,
        serving_qty: selected.serving_qty ?? 1,
        serving_unit: selected.serving_unit ?? "serving",
        servings: multiplier,
        ...scaled,
      }),
    });
    onAdded();
  }

  async function addQuick() {
    await api("/api/nutrition", {
      method: "POST",
      body: JSON.stringify({
        client_id: clientId,
        logged_on: day,
        meal_type: meal,
        food_name: quick.name.trim() || "Quick add",
        quick_add: true,
        serving_qty: 1,
        serving_unit: "serving",
        servings: 1,
        ...quick,
      }),
    });
    onAdded();
  }

  const list = tab === "recent" ? recent : tab === "frequent" ? frequent : [...local, ...external];

  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/40 p-3 sm:items-center sm:justify-center">
      <div className="card max-h-[88dvh] w-full max-w-lg overflow-y-auto p-4">
        <div className="flex items-center justify-between">
          <h2 className="display text-2xl">Add to {meal}</h2>
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(["search", "recent", "frequent", "quick"] as const).map((item) => (
            <button key={item} className={`btn px-3 text-sm ${tab === item ? "btn-primary" : "btn-ghost"}`} onClick={() => { setTab(item); setSelected(null); }}>
              {item === "search" ? "Search" : item === "recent" ? "Recent" : item === "frequent" ? "Frequent" : "Quick Add"}
            </button>
          ))}
        </div>
        <button className="btn btn-ghost mt-3 w-full" type="button">
          Barcode Scanner (Phase 2)
        </button>

        {tab === "quick" ? (
          <div className="mt-3 grid gap-2">
            <input className="field" placeholder="Food name" value={quick.name} onChange={(e) => setQuick({ ...quick, name: e.target.value })} />
            <input className="field" placeholder="Calories" value={quick.calories} onChange={(e) => setQuick({ ...quick, calories: e.target.value })} />
            <input className="field" placeholder="Protein" value={quick.protein} onChange={(e) => setQuick({ ...quick, protein: e.target.value })} />
            <input className="field" placeholder="Carbs" value={quick.carbs} onChange={(e) => setQuick({ ...quick, carbs: e.target.value })} />
            <input className="field" placeholder="Fat" value={quick.fats} onChange={(e) => setQuick({ ...quick, fats: e.target.value })} />
            <input className="field" placeholder="Fiber g" value={quick.fiber} onChange={(e) => setQuick({ ...quick, fiber: e.target.value })} />
            <input className="field" placeholder="Sodium mg" value={quick.sodium_mg} onChange={(e) => setQuick({ ...quick, sodium_mg: e.target.value })} />
            <input className="field" placeholder="Sugar g" value={quick.sugar} onChange={(e) => setQuick({ ...quick, sugar: e.target.value })} />
            <input className="field" placeholder="Saturated fat g" value={quick.saturated_fat} onChange={(e) => setQuick({ ...quick, saturated_fat: e.target.value })} />
            <input className="field" placeholder="Cholesterol mg" value={quick.cholesterol_mg} onChange={(e) => setQuick({ ...quick, cholesterol_mg: e.target.value })} />
            <input className="field" placeholder="Potassium mg" value={quick.potassium_mg} onChange={(e) => setQuick({ ...quick, potassium_mg: e.target.value })} />
            <input className="field" placeholder="Calcium mg" value={quick.calcium_mg} onChange={(e) => setQuick({ ...quick, calcium_mg: e.target.value })} />
            <input className="field" placeholder="Iron mg" value={quick.iron_mg} onChange={(e) => setQuick({ ...quick, iron_mg: e.target.value })} />
            <input className="field" placeholder="Vitamin D mcg" value={quick.vitamin_d_mcg} onChange={(e) => setQuick({ ...quick, vitamin_d_mcg: e.target.value })} />
            <button className="btn btn-primary" onClick={() => void addQuick()}>Add quick entry</button>
          </div>
        ) : (
          <>
            {tab === "search" && (
              <input className="field mt-3" placeholder="Search foods, staples, grocery, restaurant" value={query} onChange={(e) => setQuery(e.target.value)} />
            )}
            {tab === "search" && (
              <p className="mt-2 text-xs text-muted">
                Studio library loads instantly. {searchingRemote ? "Checking Open Food Facts…" : external.length ? `${external.length} more from Open Food Facts.` : "Open Food Facts is used when the studio library needs a wider match."}
              </p>
            )}
            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
              {list.map((food, index) => (
                <button
                  type="button"
                  key={`${food.id ?? food.food_name ?? food.name}-${index}`}
                  className={`block w-full rounded-2xl px-3 py-3 text-left ${selected === food ? "bg-blush" : "bg-cream"}`}
                  onClick={() => {
                    setSelected(food);
                    setServings(String(food.servings || 1));
                  }}
                >
                  <p className="font-bold">{food.name || food.food_name}</p>
                  <p className="text-xs text-muted">
                    {food.category || "Logged food"} · {food.serving_qty ?? 1} {food.serving_unit ?? "serving"} · {Math.round(Number(food.calories))} kcal
                  </p>
                </button>
              ))}
            </div>
            {selected && scaled && (
              <div className="mt-3 rounded-2xl bg-cream p-3">
                <label className="text-sm font-bold">
                  Servings
                  <input className="field mt-1" value={servings} onChange={(e) => setServings(e.target.value)} />
                </label>
                <p className="mt-2 text-sm">
                  {servings} × {selected.serving_qty ?? 1} {selected.serving_unit ?? "serving"}
                </p>
                <p className="font-bold">
                  {scaled.calories} kcal · {scaled.protein}p · {scaled.carbs}c · {scaled.fats}f · {scaled.fiber}g fiber
                </p>
                <button className="btn btn-primary mt-3 w-full" onClick={() => void addSelected()}>Add food</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Eq({ label, value, emphasize = false }: { label: string; value: number; emphasize?: boolean }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className={`display ${emphasize ? "text-4xl" : "text-2xl"}`}>{value}</p>
    </div>
  );
}

function MacroBar({ label, value, target }: { label: string; value: number; target: number }) {
  const pct = target > 0 ? Math.round((value / target) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-sm font-bold">
        <span>{label}</span>
        <span>{Math.round(value)}g / {target}g · {pct}%</span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-cream">
        <div className="h-full rounded-full bg-blush" style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
    </div>
  );
}

function sumLogs(logs: Log[]) {
  return logs.reduce(
    (sum, log) => {
      const micros = readMicros(log as unknown as Record<string, unknown>);
      return {
        calories: sum.calories + Number(log.calories),
        protein: sum.protein + Number(log.protein),
        carbs: sum.carbs + Number(log.carbs),
        fats: sum.fats + Number(log.fats),
        fiber: sum.fiber + micros.fiber,
        sodium_mg: sum.sodium_mg + micros.sodium_mg,
        sugar: sum.sugar + micros.sugar,
        saturated_fat: sum.saturated_fat + micros.saturated_fat,
        cholesterol_mg: sum.cholesterol_mg + micros.cholesterol_mg,
        potassium_mg: sum.potassium_mg + micros.potassium_mg,
        calcium_mg: sum.calcium_mg + micros.calcium_mg,
        iron_mg: sum.iron_mg + micros.iron_mg,
        vitamin_d_mcg: sum.vitamin_d_mcg + micros.vitamin_d_mcg,
      };
    },
    {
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
    },
  );
}

const MICRO_LABELS: Record<MicroField, { label: string; unit: string; kind: "limit" | "goal" }> = {
  fiber: { label: "Fiber", unit: "g", kind: "goal" },
  sodium_mg: { label: "Sodium", unit: "mg", kind: "limit" },
  sugar: { label: "Sugar", unit: "g", kind: "limit" },
  saturated_fat: { label: "Saturated fat", unit: "g", kind: "limit" },
  cholesterol_mg: { label: "Cholesterol", unit: "mg", kind: "limit" },
  potassium_mg: { label: "Potassium", unit: "mg", kind: "goal" },
  calcium_mg: { label: "Calcium", unit: "mg", kind: "goal" },
  iron_mg: { label: "Iron", unit: "mg", kind: "goal" },
  vitamin_d_mcg: { label: "Vitamin D", unit: "mcg", kind: "goal" },
};

function MicrosSection({
  client,
  totals,
  mode,
  clientId,
  onSaved,
}: {
  client: DiaryPayload["client"];
  totals: ReturnType<typeof sumLogs>;
  mode: "client" | "coach";
  clientId: string;
  onSaved: () => void;
}) {
  const [watch, setWatch] = useState({
    sodium_limit_mg: String(client.sodium_limit_mg ?? 2300),
    sugar_limit_g: client.sugar_limit_g == null ? "" : String(client.sugar_limit_g),
    saturated_fat_limit_g: client.saturated_fat_limit_g == null ? "" : String(client.saturated_fat_limit_g),
    cholesterol_limit_mg: client.cholesterol_limit_mg == null ? "" : String(client.cholesterol_limit_mg),
    potassium_goal_mg: client.potassium_goal_mg == null ? "" : String(client.potassium_goal_mg),
    calcium_goal_mg: client.calcium_goal_mg == null ? "" : String(client.calcium_goal_mg),
    iron_goal_mg: client.iron_goal_mg == null ? "" : String(client.iron_goal_mg),
    vitamin_d_goal_mcg: client.vitamin_d_goal_mcg == null ? "" : String(client.vitamin_d_goal_mcg),
  });
  const targets: Record<MicroField, number | null> = {
    fiber: null,
    sodium_mg: Number(client.sodium_limit_mg ?? 2300),
    sugar: client.sugar_limit_g == null ? null : Number(client.sugar_limit_g),
    saturated_fat: client.saturated_fat_limit_g == null ? null : Number(client.saturated_fat_limit_g),
    cholesterol_mg: client.cholesterol_limit_mg == null ? null : Number(client.cholesterol_limit_mg),
    potassium_mg: client.potassium_goal_mg == null ? null : Number(client.potassium_goal_mg),
    calcium_mg: client.calcium_goal_mg == null ? null : Number(client.calcium_goal_mg),
    iron_mg: client.iron_goal_mg == null ? null : Number(client.iron_goal_mg),
    vitamin_d_mcg: client.vitamin_d_goal_mcg == null ? null : Number(client.vitamin_d_goal_mcg),
  };

  return (
    <section className="card space-y-3 p-4">
      <h2 className="display text-2xl">Sodium & Micronutrients</h2>
      <div className="space-y-2">
        {MICRO_FIELDS.filter((field) => field !== "fiber").map((field) => {
          const meta = MICRO_LABELS[field];
          const value = totals[field];
          const target = targets[field];
          const over = meta.kind === "limit" && target != null && value > target;
          return (
            <div key={field} className="flex items-center justify-between gap-3 rounded-2xl bg-cream px-3 py-2 text-sm">
              <span className="font-bold">{meta.label}</span>
              <span className={over ? "font-bold text-[#9a3b3b]" : ""}>
                {Math.round(value * 10) / 10}{meta.unit}
                {target != null ? ` / ${target}${meta.unit}` : ""}
              </span>
            </div>
          );
        })}
      </div>
      {mode === "coach" && (
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="text-xs font-bold text-muted">Sodium limit mg
            <input className="field mt-1" type="number" value={watch.sodium_limit_mg} onChange={(e) => setWatch({ ...watch, sodium_limit_mg: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Sugar limit g
            <input className="field mt-1" type="number" value={watch.sugar_limit_g} onChange={(e) => setWatch({ ...watch, sugar_limit_g: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Saturated fat limit g
            <input className="field mt-1" type="number" value={watch.saturated_fat_limit_g} onChange={(e) => setWatch({ ...watch, saturated_fat_limit_g: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Cholesterol limit mg
            <input className="field mt-1" type="number" value={watch.cholesterol_limit_mg} onChange={(e) => setWatch({ ...watch, cholesterol_limit_mg: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Potassium goal mg
            <input className="field mt-1" type="number" value={watch.potassium_goal_mg} onChange={(e) => setWatch({ ...watch, potassium_goal_mg: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Calcium goal mg
            <input className="field mt-1" type="number" value={watch.calcium_goal_mg} onChange={(e) => setWatch({ ...watch, calcium_goal_mg: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Iron goal mg
            <input className="field mt-1" type="number" value={watch.iron_goal_mg} onChange={(e) => setWatch({ ...watch, iron_goal_mg: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Vitamin D goal mcg
            <input className="field mt-1" type="number" value={watch.vitamin_d_goal_mcg} onChange={(e) => setWatch({ ...watch, vitamin_d_goal_mcg: e.target.value })} />
          </label>
          <button
            className="btn btn-primary sm:col-span-2"
            type="button"
            onClick={() =>
              void api(`/api/clients/${clientId}`, {
                method: "PATCH",
                body: JSON.stringify({
                  sodium_limit_mg: Number(watch.sodium_limit_mg || 2300),
                  sugar_limit_g: watch.sugar_limit_g === "" ? null : Number(watch.sugar_limit_g),
                  saturated_fat_limit_g: watch.saturated_fat_limit_g === "" ? null : Number(watch.saturated_fat_limit_g),
                  cholesterol_limit_mg: watch.cholesterol_limit_mg === "" ? null : Number(watch.cholesterol_limit_mg),
                  potassium_goal_mg: watch.potassium_goal_mg === "" ? null : Number(watch.potassium_goal_mg),
                  calcium_goal_mg: watch.calcium_goal_mg === "" ? null : Number(watch.calcium_goal_mg),
                  iron_goal_mg: watch.iron_goal_mg === "" ? null : Number(watch.iron_goal_mg),
                  vitamin_d_goal_mcg: watch.vitamin_d_goal_mcg === "" ? null : Number(watch.vitamin_d_goal_mcg),
                }),
              }).then(onSaved)
            }
          >
            Save watch targets
          </button>
        </div>
      )}
    </section>
  );
}

function servingLabel(servings: number, qty: number, unit: string) {
  const amount = Number(servings) || 1;
  const size = Number(qty) || 1;
  if (!unit || unit === "serving") return `${amount} serving${amount === 1 ? "" : "s"}`;
  return `${amount} × ${size} ${unit}`;
}

function shiftDate(iso: string, days: number) {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}
