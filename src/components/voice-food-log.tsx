"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { formatStudioDate, studioToday } from "@/lib/dates";
import { MEALS, normalizeMeal, type MealName } from "@/lib/meals";
import { scaleMicros } from "@/lib/micros";
import { servingBasis, servingMultiplier } from "@/lib/servings";
import {
  foodSearchQueries,
  parseVoiceCopy,
  parseVoiceMeal,
  resolvedVoiceDay,
  resolvedVoiceMeal,
  scoreFoodName,
  spokenServings,
  type ParsedVoiceCopy,
  type SpokenFoodItem,
} from "@/lib/voice-food";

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

type ReviewItem = SpokenFoodItem & {
  servings: number;
  matches: FoodHit[];
  selected: FoodHit | null;
  unclear: boolean;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

function speechRecognitionClass() {
  if (typeof window === "undefined") return null;
  const host = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return host.SpeechRecognition || host.webkitSpeechRecognition || null;
}

function foodName(food: FoodHit) {
  return food.name || food.food_name || "Food";
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

async function searchFoods(query: string) {
  const found = new Map<string, FoodHit>();
  for (const term of foodSearchQueries(query)) {
    const local = await api<FoodHit[]>(`/api/food-library?q=${encodeURIComponent(term)}`);
    for (const food of local) found.set(`${food.id ?? ""}:${foodName(food)}`, food);
  }
  const rankedLocal = [...found.values()]
    .map((food) => ({ food, score: scoreFoodName(query, foodName(food)) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score);
  const clearLocal = rankedLocal[0] && rankedLocal[0].score >= 78 && rankedLocal[0].score - (rankedLocal[1]?.score ?? 0) >= 12;
  if (!clearLocal) {
    for (const term of foodSearchQueries(query)) {
      try {
        const remote = await api<{ foods: FoodHit[] }>(`/api/food-search?q=${encodeURIComponent(term)}`);
        for (const food of remote.foods ?? []) found.set(`${food.id ?? ""}:${foodName(food)}`, food);
      } catch {
        // Studio library matches are enough when the wider search is unavailable.
      }
      const ranked = [...found.values()].filter((food) => scoreFoodName(query, foodName(food)) >= 30);
      if (ranked.length >= 3) break;
    }
  }
  return [...found.values()]
    .map((food) => ({ food, score: scoreFoodName(query, foodName(food)) }))
    .filter((row) => row.score >= 30)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
}

export function VoiceFoodLogButton({
  clientId,
  day,
  onLogged,
}: {
  clientId: string;
  day: string;
  onLogged: (day: string, meal: MealName) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-blush w-full" type="button" onClick={() => setOpen(true)}>
        <MicIcon />
        Log with microphone
      </button>
      {open ? (
        <VoiceFoodLogDialog
          clientId={clientId}
          day={day}
          onClose={() => setOpen(false)}
          onLogged={(loggedDay, meal) => {
            setOpen(false);
            onLogged(loggedDay, meal);
          }}
        />
      ) : null}
    </>
  );
}

function VoiceFoodLogDialog({
  clientId,
  day,
  onClose,
  onLogged,
}: {
  clientId: string;
  day: string;
  onClose: () => void;
  onLogged: (day: string, meal: MealName) => void;
}) {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const heardRef = useRef("");
  const reviewedRef = useRef("");
  const [supported] = useState(() => Boolean(speechRecognitionClass()));
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [typed, setTyped] = useState("");
  const [meal, setMeal] = useState<MealName>("Meal 1");
  const [loggedOn, setLoggedOn] = useState(day || studioToday());
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [copy, setCopy] = useState<ParsedVoiceCopy | null>(null);
  const [copyFoods, setCopyFoods] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => recognitionRef.current?.stop();
  }, []);

  useEffect(() => {
    if (!copy) return;
    let cancelled = false;
    void api<{ logs: { meal_type: string; food_name: string }[] }>(`/api/nutrition?clientId=${clientId}&date=${copy.fromDay}`)
      .then((payload) => {
        if (cancelled) return;
        setCopyFoods(payload.logs.filter((log) => normalizeMeal(log.meal_type) === copy.meal).map((log) => log.food_name));
      })
      .catch(() => {
        if (!cancelled) setCopyFoods([]);
      });
    return () => {
      cancelled = true;
    };
  }, [clientId, copy]);

  async function review(text: string) {
    const spoken = text.trim();
    if (!spoken || reviewedRef.current === spoken) return;
    reviewedRef.current = spoken;
    const copyCommand = parseVoiceCopy(spoken, day);
    if (copyCommand) {
      setBusy(true);
      setError("");
      setItems([]);
      try {
        const payload = await api<{ logs: { meal_type: string; food_name: string }[] }>(
          `/api/nutrition?clientId=${clientId}&date=${copyCommand.fromDay}`,
        );
        setCopy(copyCommand);
        setCopyFoods(payload.logs.filter((log) => normalizeMeal(log.meal_type) === copyCommand.meal).map((log) => log.food_name));
      } catch (err) {
        reviewedRef.current = "";
        setCopy(null);
        setCopyFoods([]);
        setError(err instanceof Error ? err.message : "Could not read that meal");
      } finally {
        setBusy(false);
      }
      return;
    }
    setCopy(null);
    setCopyFoods([]);
    const parsed = parseVoiceMeal(spoken);
    if (!parsed.items.length) {
      setError(/\bcopy\b/i.test(spoken) ? "Say which meal to copy, and the date to copy from or to." : "I could not hear a food. Try again, or type what you ate.");
      setItems([]);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const nextMeal = resolvedVoiceMeal(parsed);
      const nextDay = resolvedVoiceDay(parsed, day);
      setMeal(nextMeal);
      setLoggedOn(nextDay);
      const reviewed: ReviewItem[] = [];
      for (const item of parsed.items) {
        const ranked = await searchFoods(item.foodQuery);
        const best = ranked[0];
        const second = ranked[1];
        const clear = Boolean(best && best.score >= 78 && best.score - (second?.score ?? 0) >= 12);
        const selected = clear ? best.food : null;
        reviewed.push({
          ...item,
          servings: selected ? spokenServings(item.quantity, item.unit, selected) : item.quantity,
          matches: ranked.map((row) => row.food),
          selected,
          unclear: !clear,
        });
      }
      setItems(reviewed);
    } catch (err) {
      reviewedRef.current = "";
      setError(err instanceof Error ? err.message : "Could not match those foods");
    } finally {
      setBusy(false);
    }
  }

  function startListening() {
    const Recognition = speechRecognitionClass();
    if (!Recognition) {
      setError("This browser cannot use the microphone for speech. Type what you ate instead.");
      return;
    }
    setError("");
    setItems([]);
    setCopy(null);
    heardRef.current = "";
    reviewedRef.current = "";
    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      const parts: string[] = [];
      for (let index = 0; index < event.results.length; index += 1) {
        parts.push(event.results[index][0]?.transcript ?? "");
      }
      const text = parts.join(" ").trim();
      heardRef.current = text;
      setTranscript(text);
      const last = event.results[event.results.length - 1];
      if (last?.isFinal && text) {
        recognition.stop();
        void review(text);
      }
    };
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error === "not-allowed") setError("Microphone permission is needed to log food by voice.");
      else if (event.error === "no-speech") setError("I did not hear anything. Tap the microphone and try again.");
      else setError("The microphone stopped. Try again, or type what you ate.");
    };
    recognition.onend = () => {
      setListening(false);
      if (heardRef.current) void review(heardRef.current);
    };
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  function chooseMatch(index: number, food: FoodHit) {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              selected: food,
              unclear: false,
              servings: spokenServings(item.quantity, item.unit, food),
            }
          : item,
      ),
    );
  }

  async function confirmCopy() {
    recognitionRef.current?.stop();
    if (!copy) return;
    if (copy.fromDay === copy.toDay) {
      setError("Choose a different day to copy from or to.");
      return;
    }
    if (!copyFoods.length) {
      setError(`No foods are logged for ${copy.meal} on that day.`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api("/api/nutrition/copy-meal", {
        method: "POST",
        body: JSON.stringify({
          client_id: clientId,
          from_day: copy.fromDay,
          to_day: copy.toDay,
          meal_type: copy.meal,
          to_meal: copy.meal,
        }),
      });
      onLogged(copy.toDay, copy.meal);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not copy that meal");
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    recognitionRef.current?.stop();
    if (!items.length || items.some((item) => !item.selected)) {
      setError("Choose a match for each food before logging.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      for (const item of items) {
        const food = item.selected;
        if (!food) continue;
        const amount = item.servings > 0 ? item.servings : 1;
        const baseServings = food.servings && food.food_name ? food.servings : 1;
        const multiplier = servingMultiplier(amount, "serving", food) / baseServings;
        const basis = servingBasis(food);
        await api("/api/nutrition", {
          method: "POST",
          body: JSON.stringify({
            client_id: clientId,
            logged_on: loggedOn,
            meal_type: meal,
            food_name: foodName(food),
            food_id: food.id && !String(food.id).startsWith("off-") ? food.id : null,
            serving_qty: food.serving_qty ?? 1,
            serving_unit: food.serving_unit ?? "serving",
            servings: amount,
            logged_amount: amount,
            logged_unit: "serving",
            serving_grams: basis.grams,
            serving_ml: basis.ml,
            calories: round1(Number(food.calories) * multiplier),
            protein: round1(Number(food.protein) * multiplier),
            carbs: round1(Number(food.carbs) * multiplier),
            fats: round1(Number(food.fats) * multiplier),
            ...scaleMicros(food as unknown as Record<string, unknown>, multiplier, 1),
          }),
        });
      }
      onLogged(loggedOn, meal);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not log those foods");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 pb-[calc(5.75rem+env(safe-area-inset-bottom))] sm:items-center sm:pb-3">
      <div className="card flex max-h-[min(90dvh,calc(100dvh-7rem))] w-full max-w-lg flex-col overflow-hidden p-4" role="dialog" aria-labelledby="voice-food-title">
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Food log</p>
            <h2 id="voice-food-title" className="display text-3xl">Say what you ate</h2>
          </div>
          <button className="btn btn-ghost" type="button" onClick={onClose}>Close</button>
        </div>
        <p className="text-sm text-muted">
          Tap the microphone and say something like “log 2 large eggs and 2 slices of bacon for meal 1 today,” or “copy meal 1 from yesterday.” Nothing is logged or copied until you confirm.
        </p>
        <button
          className={`btn w-full ${listening ? "btn-primary" : "btn-blush"}`}
          type="button"
          onClick={() => (listening ? recognitionRef.current?.stop() : startListening())}
          aria-label={listening ? "Stop listening" : "Log food with microphone"}
        >
          <MicIcon />
          {listening ? "Listening…" : "Tap to speak"}
        </button>
        {!supported ? (
          <p className="text-sm text-muted">This browser does not support speech recognition. You can still type the meal below.</p>
        ) : null}
        {transcript ? <p className="rounded-2xl bg-cream px-3 py-2 text-sm">Heard: {transcript}</p> : null}
        <label className="grid gap-1 text-sm font-bold">
          Or type what you ate or want copied
          <input
            className="field"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder="2 large eggs for meal 1 today, or copy meal 1 from yesterday"
          />
        </label>
        <button
          className="btn btn-ghost w-full"
          type="button"
          disabled={!typed.trim() || busy}
          onClick={() => {
            reviewedRef.current = "";
            setTranscript(typed.trim());
            void review(typed.trim());
          }}
        >
          Review typed command
        </button>
        {error ? <p className="text-sm font-bold text-[#9b2c2c]">{error}</p> : null}
        {copy ? (
          <div className="space-y-3">
            <p className="text-sm text-muted">Confirm this copy before it is applied. This uses the same Copy Meal action as the diary.</p>
            <label className="grid gap-1 text-sm font-bold">
              Meal
              <select
                className="field"
                value={copy.meal}
                onChange={(event) => setCopy({ ...copy, meal: event.target.value as MealName })}
              >
                {MEALS.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1 text-sm font-bold">
                Copy from
                <input
                  className="field"
                  type="date"
                  value={copy.fromDay}
                  onChange={(event) => setCopy({ ...copy, fromDay: event.target.value })}
                />
              </label>
              <label className="grid gap-1 text-sm font-bold">
                Copy to
                <input
                  className="field"
                  type="date"
                  value={copy.toDay}
                  onChange={(event) => setCopy({ ...copy, toDay: event.target.value })}
                />
              </label>
            </div>
            <p className="font-bold">
              Copy {copy.meal} from {formatStudioDate(copy.fromDay, "long")} to {formatStudioDate(copy.toDay, "long")}
            </p>
            {copyFoods.length ? (
              <ul className="space-y-1 text-sm">
                {copyFoods.map((food, index) => (
                  <li key={`${food}-${index}`}>{food}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm font-bold text-[#9a5b12]">No foods are logged for {copy.meal} on {formatStudioDate(copy.fromDay, "long")}.</p>
            )}
          </div>
        ) : null}
        {items.length > 0 ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1 text-sm font-bold">
                Meal
                <select className="field" value={meal} onChange={(event) => setMeal(event.target.value as MealName)}>
                  {MEALS.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-bold">
                Day
                <input className="field" type="date" value={loggedOn} onChange={(event) => setLoggedOn(event.target.value)} />
              </label>
            </div>
            <p className="text-sm text-muted">
              Confirm {meal} on {formatStudioDate(loggedOn, "long")}. Change a match if a food was misheard.
            </p>
            {items.map((item, index) => (
              <div key={`${item.spoken}-${index}`} className="space-y-2 rounded-2xl bg-cream p-3">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Heard</p>
                <p className="font-bold">{item.spoken}</p>
                {item.selected ? (
                  <p className="text-sm">
                    {foodName(item.selected)} · {item.servings} serving{item.servings === 1 ? "" : "s"} · {Math.round(Number(item.selected.calories) * item.servings)} kcal
                  </p>
                ) : (
                  <p className="text-sm font-bold text-[#9a5b12]">This food is unclear. Pick the match.</p>
                )}
                <label className="grid gap-1 text-sm font-bold">
                  Servings
                  <input
                    className="field"
                    inputMode="decimal"
                    value={String(item.servings)}
                    onChange={(event) => {
                      const next = Number(event.target.value);
                      setItems((current) =>
                        current.map((row, rowIndex) => (rowIndex === index ? { ...row, servings: Number.isFinite(next) ? next : row.servings } : row)),
                      );
                    }}
                  />
                </label>
                {(item.unclear || item.matches.length > 1) && (
                  <div className="space-y-2">
                    {item.matches.map((food) => (
                      <button
                        key={`${food.id ?? foodName(food)}`}
                        type="button"
                        className={`block w-full rounded-2xl px-3 py-2 text-left ${item.selected && foodName(item.selected) === foodName(food) ? "bg-blush" : "bg-white"}`}
                        onClick={() => chooseMatch(index, food)}
                      >
                        <p className="font-bold">{foodName(food)}</p>
                        <p className="text-xs text-muted">
                          {food.category || food.source || "Food"} · {food.serving_qty ?? 1} {food.serving_unit ?? "serving"} · {Math.round(Number(food.calories))} kcal
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : null}
        </div>
        {copy ? (
          <button className="btn btn-primary mt-3 w-full" type="button" disabled={busy} onClick={() => void confirmCopy()}>
            Confirm and copy
          </button>
        ) : items.length > 0 ? (
          <button className="btn btn-primary mt-3 w-full" type="button" disabled={busy} onClick={() => void confirm()}>
            Confirm and log
          </button>
        ) : null}
      </div>
    </div>
  );
}

function MicIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="2" />
      <path d="M6 11a6 6 0 0 0 12 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 17v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
