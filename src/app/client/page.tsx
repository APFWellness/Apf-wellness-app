"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "@/components/session";
import { MacroSummaryRows, MacroViewToggle, useMacroView } from "@/components/macro-summary";
import { WhatCanIEatButton, WhatCanIEatDialog } from "@/components/what-can-i-eat";
import type { SuggestMacro } from "@/lib/food-suggestions";
import { api } from "@/lib/api";
import { formatStudioDate } from "@/lib/dates";
import { budgetFromDiary } from "@/lib/food-budget";
import { CheckInTaskCard, type CheckInTask } from "@/components/check-in-task";
import { AddWorkoutButton } from "@/components/client-workout-dialog";

type TodayPayload = {
  today: string;
  client: {
    id: string;
    name: string;
    coach_name: string;
    program_name: string | null;
    calorie_target: number;
    protein_target: number;
    carb_target: number;
    fat_target: number;
    current_week: number;
    macro_variance_mode?: string;
    macro_variance_value?: number;
    sodium_limit_mg?: number;
  };
  day_target?: {
    day_type: string;
    calorie_target: number;
    protein_target: number;
    carb_target: number;
    fat_target: number;
    fiber_target?: number;
  };
  workout: { id: string; name: string; focus: string; week_number: number; day_number: number; phase_name?: string | null } | null;
  client_workouts?: { id: string; name: string; status?: string }[];
  optionalSaturday?: string;
  calendarLabel?: string;
  session: { id: string; status: string } | null;
  habits: { id: string; name: string; completed: boolean; notes?: string; target?: string }[];
  cardio?: {
    id: string;
    activity: string;
    duration_min: number;
    distance_mi: number | null;
    notes: string;
    completed: boolean;
    actual_duration_min: number | null;
    actual_distance_mi: number | null;
  }[];
  nutrition: { calories: number; protein: number; carbs: number; fats: number; fiber?: number; sodium_mg?: number };
  streak: number;
  restDay: boolean;
  check_ins?: CheckInTask[];
};

export default function ClientTodayPage() {
  const { me } = useSession();
  const [data, setData] = useState<TodayPayload | null>(null);

  async function load() {
    if (!me?.prefs.active_client_id) return;
    setData(await api<TodayPayload>(`/api/today?clientId=${me.prefs.active_client_id}`));
  }

  useEffect(() => {
    void load();
  }, [me?.prefs.active_client_id]);

  if (!data) return <p>Loading today…</p>;
  const calories = Number(data.nutrition?.calories ?? 0);
  const protein = Number(data.nutrition?.protein ?? 0);
  const calorieGoal = data.day_target?.calorie_target ?? data.client.calorie_target;
  const proteinGoal = data.day_target?.protein_target ?? data.client.protein_target;
  const carbGoal = data.day_target?.carb_target ?? data.client.carb_target;
  const fatGoal = data.day_target?.fat_target ?? data.client.fat_target;
  const fiberGoal = data.day_target?.fiber_target ?? 25;
  const carbs = Number(data.nutrition?.carbs ?? 0);
  const fats = Number(data.nutrition?.fats ?? 0);
  const fiber = Number(data.nutrition?.fiber ?? 0);
  const sodium = Number(data.nutrition?.sodium_mg ?? 0);
  const sodiumLimit = Number(data.client.sodium_limit_mg ?? 2300);
  const remaining = Math.round(calorieGoal - calories);
  const caloriePct = Math.min(100, Math.round((calories / calorieGoal) * 100));

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{formatStudioDate(data.today, "long")}</p>
        <h1 className="display text-4xl">Hello, {data.client.name.split(" ")[0]}</h1>
        <p className="text-muted">{data.client.coach_name ? `Coached by ${data.client.coach_name}` : "No trainer assigned"}</p>
      </div>

      <section className="card overflow-hidden">
        <div className="bg-charcoal px-5 py-4 text-white">
          <p className="text-xs uppercase tracking-[0.16em] text-blush">Today&apos;s session</p>
          <h2 className="display mt-1 text-3xl">{data.workout?.name ?? "Recovery day"}</h2>
          <p className="text-sm text-white/70">
            {data.client.program_name ?? "No program assigned"} · Week {data.client.current_week}
          </p>
        </div>
        <div className="space-y-3 p-5">
          <p>{data.workout?.focus ?? (data.calendarLabel || data.optionalSaturday || "Use today for mobility, steps, and protein.")}</p>
          {data.workout?.phase_name ? <p className="text-sm text-muted">{data.workout.phase_name}</p> : null}
          {data.workout && (
            <>
              <Link
                className="btn btn-blush w-full"
                href={
                  data.session?.status === "completed"
                    ? `/client/workout?workoutId=${data.workout.id}&sessionId=${data.session.id}&from=/client`
                    : data.session
                      ? `/client/workout?workoutId=${data.workout.id}&start=1&from=/client`
                      : `/client/workout?workoutId=${data.workout.id}&from=/client`
                }
              >
                {data.session?.status === "completed" ? "Edit workout" : data.session ? "Continue workout" : "Open workout"}
              </Link>
              {data.session?.status === "completed" ? (
                <Link className="btn btn-ghost w-full" href={`/client/workout?workoutId=${data.workout.id}&from=/client`}>
                  Start again
                </Link>
              ) : null}
            </>
          )}
        </div>
      </section>

      {(data.client_workouts ?? []).length > 0 && (
        <section className="card space-y-3 p-5">
          <h2 className="display text-2xl">Your workouts</h2>
          {(data.client_workouts ?? []).map((workout) => (
            <Link
              key={workout.id}
              className="block rounded-2xl bg-cream px-4 py-3"
              href={
                workout.status === "completed"
                  ? `/client/workout?workoutId=${workout.id}&clientId=${data.client.id}&from=/client`
                  : `/client/workout?workoutId=${workout.id}&start=1&clientId=${data.client.id}&from=/client`
              }
            >
              <p className="font-bold">{workout.name}</p>
              <p className="text-sm text-muted">Client workout · Strength{workout.status === "completed" ? " · Completed" : ""}</p>
            </Link>
          ))}
        </section>
      )}

      <AddWorkoutButton clientId={data.client.id} defaultDate={data.today} from="/client" onSaved={() => void load()} />

      {(data.check_ins ?? []).length > 0 && (
        <section className="space-y-3">
          {(data.check_ins ?? []).map((task) => (
            <CheckInTaskCard key={`${task.series_id}-${task.scheduled_on}`} clientId={data.client.id} task={task} onChanged={() => void load()} />
          ))}
        </section>
      )}

      {(data.cardio ?? []).length > 0 && (
        <section className="card space-y-3 p-5">
          <h2 className="display text-2xl">Today&apos;s cardio</h2>
          {(data.cardio ?? []).map((item) => (
            <TodayCardio key={item.id} item={item} onSaved={() => void load()} />
          ))}
        </section>
      )}

      <TodayMacros
        clientId={data.client.id}
        onLogged={() => void load()}
        dayLabel={formatStudioDate(data.today, "long")}
        calories={calories}
        calorieGoal={calorieGoal}
        protein={protein}
        proteinGoal={proteinGoal}
        carbs={carbs}
        carbGoal={carbGoal}
        fats={fats}
        fatGoal={fatGoal}
        fiber={fiber}
        fiberGoal={fiberGoal}
        sodium={sodium}
        sodiumLimit={sodiumLimit}
        remaining={remaining}
        caloriePct={caloriePct}
        varianceMode={data.client.macro_variance_mode}
        varianceValue={data.client.macro_variance_value}
      />

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="display text-2xl">Daily habits</h2>
          <span className="chip bg-cream">{data.streak}-day streak</span>
        </div>
        <div className="mt-3 space-y-2">
          {data.habits.length === 0 && <p className="text-sm text-muted">No habits are on this Trainerize plan yet.</p>}
          {data.habits.map((habit) => (
            <button
              key={habit.id}
              className={`tap flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left ${habit.completed ? "bg-[#e5f3ea]" : "bg-cream"}`}
              onClick={() =>
                void api("/api/habits/toggle", {
                  method: "POST",
                  body: JSON.stringify({ habit_id: habit.id }),
                }).then(load)
              }
            >
              <span>
                <span className="font-bold">{habit.name}</span>
                {(habit.target || habit.notes) && (
                  <span className="mt-1 block text-sm text-muted">{[habit.target, habit.notes].filter(Boolean).join(" · ")}</span>
                )}
              </span>
              <span>{habit.completed ? "Done" : "Tap to check"}</span>
            </button>
          ))}
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const name = String(new FormData(form).get("habit") || "").trim();
            if (!name || !data.client.id) return;
            void api("/api/habits", { method: "POST", body: JSON.stringify({ client_id: data.client.id, name }) }).then(() => {
              form.reset();
              return load();
            });
          }}
        >
          <input className="field" name="habit" placeholder="Habit name" list="habit-library" />
          <HabitLibraryList />
          <button className="btn btn-primary" type="submit">+ Add Habit</button>
        </form>
      </section>

      <Link href="/store" className="card block p-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Programs store</p>
        <p className="display mt-1 text-2xl">Browse APF premade programs</p>
      </Link>
    </div>
  );
}

function TodayCardio({
  item,
  onSaved,
}: {
  item: NonNullable<TodayPayload["cardio"]>[number];
  onSaved: () => void;
}) {
  const [minutes, setMinutes] = useState(String(item.actual_duration_min ?? item.duration_min));
  const [distance, setDistance] = useState(
    item.actual_distance_mi == null ? (item.distance_mi == null ? "" : String(item.distance_mi)) : String(item.actual_distance_mi),
  );
  return (
    <div className="rounded-2xl bg-cream p-3">
      <p className="font-bold">{item.activity}</p>
      <p className="text-sm text-muted">
        Target {Math.round(item.duration_min)} min{item.distance_mi ? ` · ${item.distance_mi} mi` : ""}
      </p>
      {item.notes && <p className="text-sm text-muted">{item.notes}</p>}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <input className="field" inputMode="decimal" value={minutes} onChange={(e) => setMinutes(e.target.value)} aria-label="Actual minutes" />
        <input className="field" inputMode="decimal" value={distance} onChange={(e) => setDistance(e.target.value)} aria-label="Actual miles" placeholder="Miles" />
      </div>
      <button
        className={`btn mt-2 w-full ${item.completed ? "btn-ghost" : "btn-primary"}`}
        type="button"
        onClick={() =>
          void api(`/api/cardio/${item.id}`, {
            method: "PATCH",
            body: JSON.stringify({
              actual_duration_min: Number(minutes),
              actual_distance_mi: distance === "" ? null : Number(distance),
              completed: !item.completed,
            }),
          }).then(onSaved)
        }
      >
        {item.completed ? "Completed" : "Mark cardio done"}
      </button>
    </div>
  );
}

function TodayMacros({
  clientId,
  onLogged,
  dayLabel,
  calories,
  calorieGoal,
  protein,
  proteinGoal,
  carbs,
  carbGoal,
  fats,
  fatGoal,
  fiber,
  fiberGoal,
  sodium,
  sodiumLimit,
  remaining,
  caloriePct,
  varianceMode,
  varianceValue,
}: {
  clientId: string;
  onLogged: () => void;
  dayLabel: string;
  calories: number;
  calorieGoal: number;
  protein: number;
  proteinGoal: number;
  carbs: number;
  carbGoal: number;
  fats: number;
  fatGoal: number;
  fiber: number;
  fiberGoal: number;
  sodium: number;
  sodiumLimit: number;
  remaining: number;
  caloriePct: number;
  varianceMode?: string;
  varianceValue?: number;
}) {
  const [macroView, setMacroView] = useMacroView();
  const [suggestMacro, setSuggestMacro] = useState<SuggestMacro | null>(null);
  const remainingMacros = {
    calories: remaining,
    protein: proteinGoal - protein,
    carbs: carbGoal - carbs,
    fats: fatGoal - fats,
    fiber: fiberGoal - fiber,
  };
  const macroBudget = budgetFromDiary({
    calorieGoal,
    proteinGoal,
    carbGoal,
    fatGoal,
    calories,
    protein,
    carbs,
    fats,
    varianceMode,
    varianceValue,
  });
  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Today&apos;s Macros</p>
          <h2 className="display text-2xl">{dayLabel}</h2>
        </div>
        <p className="text-sm font-bold">{remaining} kcal left</p>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-cream">
        <div className="h-full rounded-full bg-blush" style={{ width: `${caloriePct}%` }} />
      </div>
      <p className="mt-2 text-sm text-muted">{Math.round(calories)} / {calorieGoal} kcal</p>
      <div className="mt-4 flex justify-center">
        <MacroViewToggle mode={macroView} onChange={setMacroView} />
      </div>
      <div className="mt-4">
        <MacroSummaryRows
          mode={macroView}
          onSelectMacro={setSuggestMacro}
          values={{
            protein,
            proteinGoal,
            carbs,
            carbGoal,
            fats,
            fatGoal,
            fiber,
            fiberGoal,
            sodium,
            sodiumLimit,
          }}
        />
      </div>
      <div className="mt-4">
        <WhatCanIEatButton clientId={clientId} remaining={remainingMacros} budget={macroBudget} onLogged={onLogged} />
      </div>
      {suggestMacro && (
        <WhatCanIEatDialog
          clientId={clientId}
          remaining={remainingMacros}
          budget={macroBudget}
          macro={suggestMacro}
          onMacro={setSuggestMacro}
          onClose={() => setSuggestMacro(null)}
          onLogged={onLogged}
        />
      )}
      <Link href="/client/nutrition" className="btn btn-ghost mt-4 w-full">Open nutrition diary</Link>
    </section>
  );
}

function HabitLibraryList() {
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => {
    void api<{ name: string }[]>("/api/habit-library").then((rows) => setNames(rows.map((row) => row.name))).catch(() => setNames([]));
  }, []);
  return (
    <datalist id="habit-library">
      {names.map((name) => <option key={name} value={name} />)}
    </datalist>
  );
}
