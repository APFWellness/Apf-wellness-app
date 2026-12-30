"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { studioToday } from "@/lib/dates";
import { unlockRestAudio } from "@/lib/rest-audio";

const CLIENT_CARDIO = ["Walking", "Treadmill", "Running", "Cycling", "Elliptical", "StairMaster", "Rowing", "Swimming", "Hiking", "Custom"] as const;

type ExercisePick = {
  exercise_id: string;
  name: string;
  sets: string;
  reps: string;
  rest_seconds: string;
};

type LibraryExercise = { id: string; name: string; muscle_group?: string };

export function ClientWorkoutDialog({
  clientId,
  defaultDate,
  from,
  onClose,
  onSaved,
}: {
  clientId: string;
  defaultDate?: string;
  from: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<"cardio" | "strength" | null>(null);
  const [date, setDate] = useState(defaultDate || studioToday());
  const [activity, setActivity] = useState<(typeof CLIENT_CARDIO)[number]>("Walking");
  const [customName, setCustomName] = useState("");
  const [duration, setDuration] = useState("30");
  const [distance, setDistance] = useState("");
  const [distanceUnit, setDistanceUnit] = useState<"mi" | "km">("mi");
  const [calories, setCalories] = useState("");
  const [speed, setSpeed] = useState("");
  const [resistance, setResistance] = useState("");
  const [notes, setNotes] = useState("");
  const [workoutName, setWorkoutName] = useState("");
  const [query, setQuery] = useState("");
  const [customExercise, setCustomExercise] = useState("");
  const [results, setResults] = useState<LibraryExercise[]>([]);
  const [recent, setRecent] = useState<LibraryExercise[]>([]);
  const [exercises, setExercises] = useState<ExercisePick[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (kind !== "strength") return;
    void api<LibraryExercise[]>(`/api/client-workouts/recent?clientId=${clientId}`).then(setRecent).catch(() => setRecent([]));
  }, [clientId, kind]);

  useEffect(() => {
    if (kind !== "strength") return;
    const handle = window.setTimeout(() => {
      void api<LibraryExercise[]>(`/api/exercises?q=${encodeURIComponent(query)}&limit=8`)
        .then(setResults)
        .catch(() => setResults([]));
    }, 200);
    return () => window.clearTimeout(handle);
  }, [kind, query]);

  function addExercise(exercise: LibraryExercise) {
    setExercises((current) => [
      ...current,
      { exercise_id: exercise.id, name: exercise.name, sets: "3", reps: "10", rest_seconds: "90" },
    ]);
    setQuery("");
  }

  async function saveCardio(completed: boolean) {
    setBusy(true);
    setError("");
    try {
      await api("/api/cardio", {
        method: "POST",
        body: JSON.stringify({
          client_id: clientId,
          activity,
          custom_name: customName,
          duration_min: Number(duration),
          distance,
          distance_unit: distanceUnit,
          calories,
          speed,
          resistance,
          notes,
          scheduled_on: date,
          completed,
        }),
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save cardio");
    } finally {
      setBusy(false);
    }
  }

  async function saveStrength(action: "start" | "schedule" | "complete") {
    setBusy(true);
    setError("");
    try {
      const saved = await api<{ id: string }>("/api/client-workouts", {
        method: "POST",
        body: JSON.stringify({
          client_id: clientId,
          name: workoutName,
          scheduled_on: date,
          action,
          exercises: exercises.map((exercise) => ({
            exercise_id: exercise.exercise_id || undefined,
            custom_name: exercise.exercise_id ? undefined : exercise.name,
            sets: Number(exercise.sets),
            reps: exercise.reps,
            rest_seconds: Number(exercise.rest_seconds),
          })),
        }),
      });
      onSaved();
      if (action === "start") {
        void unlockRestAudio();
        router.push(`/client/workout?workoutId=${saved.id}&start=1&clientId=${clientId}&from=${encodeURIComponent(from)}`);
        return;
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save workout");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#111111]/45 p-4 sm:items-center" onClick={onClose}>
      <div
        className="max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-[24px] border border-[#111111]/10 bg-[#F6F2EC] p-5"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-labelledby="add-workout-title"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#6b645c]">Your training</p>
        <h2 id="add-workout-title" className="display text-3xl text-[#111111]">
          {kind === "cardio" ? "Add cardio" : kind === "strength" ? "Add strength" : "Add workout"}
        </h2>
        {!kind ? (
          <div className="grid gap-2">
            <button className="btn btn-primary w-full" type="button" onClick={() => setKind("cardio")}>Cardio</button>
            <button className="btn btn-blush w-full" type="button" onClick={() => setKind("strength")}>Strength</button>
            <button className="btn btn-ghost w-full" type="button" onClick={onClose}>Cancel</button>
          </div>
        ) : null}

        {kind === "cardio" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {CLIENT_CARDIO.map((item) => (
                <button key={item} className={`btn ${activity === item ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setActivity(item)}>
                  {item}
                </button>
              ))}
            </div>
            {activity === "Custom" ? (
              <input className="field" aria-label="Custom activity" placeholder="Custom activity" value={customName} onChange={(e) => setCustomName(e.target.value)} />
            ) : null}
            <label className="grid gap-1 text-sm font-bold">
              Date
              <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="grid gap-1 text-sm font-bold">
              Time (minutes)
              <input className="field" type="number" min={1} value={duration} onChange={(e) => setDuration(e.target.value)} />
            </label>
            <label className="grid gap-1 text-sm font-bold">
              Speed
              <input className="field" value={speed} onChange={(e) => setSpeed(e.target.value)} />
            </label>
            <label className="grid gap-1 text-sm font-bold">
              Resistance
              <input className="field" value={resistance} onChange={(e) => setResistance(e.target.value)} />
            </label>
            <div className="grid grid-cols-[1fr_5.5rem] gap-2">
              <label className="grid gap-1 text-sm font-bold">
                Distance
                <input className="field" type="number" min={0} step="0.1" value={distance} onChange={(e) => setDistance(e.target.value)} />
              </label>
              <label className="grid gap-1 text-sm font-bold">
                Unit
                <select className="field" value={distanceUnit} onChange={(e) => setDistanceUnit(e.target.value === "km" ? "km" : "mi")}>
                  <option value="mi">mi</option>
                  <option value="km">km</option>
                </select>
              </label>
            </div>
            <label className="grid gap-1 text-sm font-bold">
              Calories
              <input className="field" type="number" min={0} value={calories} onChange={(e) => setCalories(e.target.value)} />
            </label>
            <label className="grid gap-1 text-sm font-bold">
              Notes
              <input className="field" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </label>
            <button className="btn btn-primary w-full" type="button" disabled={busy} onClick={() => void saveCardio(true)}>Log as completed</button>
            <button className="btn btn-blush w-full" type="button" disabled={busy} onClick={() => void saveCardio(false)}>Schedule</button>
            <button className="btn btn-ghost w-full" type="button" onClick={() => setKind(null)}>Back</button>
          </div>
        ) : null}

        {kind === "strength" ? (
          <div className="space-y-3">
            <label className="grid gap-1 text-sm font-bold">
              Workout name
              <input className="field" value={workoutName} onChange={(e) => setWorkoutName(e.target.value)} />
            </label>
            <label className="grid gap-1 text-sm font-bold">
              Date
              <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            {recent.length ? (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Recent</p>
                <div className="flex flex-wrap gap-2">
                  {recent.map((exercise) => (
                    <button key={exercise.id} className="btn btn-ghost" type="button" onClick={() => addExercise(exercise)}>{exercise.name}</button>
                  ))}
                </div>
              </div>
            ) : null}
            <label className="grid gap-1 text-sm font-bold">
              Search exercises
              <input className="field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the exercise library" />
            </label>
            {query ? (
              <div className="space-y-1">
                {results.map((exercise) => (
                  <button key={exercise.id} className="block w-full rounded-2xl bg-white px-3 py-2 text-left text-sm font-bold" type="button" onClick={() => addExercise(exercise)}>
                    {exercise.name}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="flex gap-2">
              <input className="field" aria-label="Custom exercise" placeholder="Custom exercise name" value={customExercise} onChange={(e) => setCustomExercise(e.target.value)} />
              <button
                className="btn btn-ghost"
                type="button"
                onClick={() => {
                  if (!customExercise.trim()) return;
                  setExercises((current) => [...current, { exercise_id: "", name: customExercise.trim(), sets: "3", reps: "10", rest_seconds: "90" }]);
                  setCustomExercise("");
                }}
              >
                Add
              </button>
            </div>
            {exercises.map((exercise, index) => (
              <div key={`${exercise.name}-${index}`} className="space-y-2 rounded-2xl bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold">{exercise.name}</p>
                  <button className="text-xs font-bold" type="button" onClick={() => setExercises((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <label className="text-xs font-bold text-muted">Sets<input className="field mt-1" type="number" min={1} value={exercise.sets} onChange={(e) => setExercises((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, sets: e.target.value } : item))} /></label>
                  <label className="text-xs font-bold text-muted">Reps<input className="field mt-1" value={exercise.reps} onChange={(e) => setExercises((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, reps: e.target.value } : item))} /></label>
                  <label className="text-xs font-bold text-muted">Rest<input className="field mt-1" type="number" min={0} value={exercise.rest_seconds} onChange={(e) => setExercises((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, rest_seconds: e.target.value } : item))} /></label>
                </div>
              </div>
            ))}
            <button className="btn btn-primary w-full" type="button" disabled={busy} onClick={() => void saveStrength("start")}>Start workout</button>
            <button className="btn btn-blush w-full" type="button" disabled={busy} onClick={() => void saveStrength("schedule")}>Save to schedule</button>
            <button className="btn btn-ghost w-full" type="button" disabled={busy} onClick={() => void saveStrength("complete")}>Log completed</button>
            <button className="btn btn-ghost w-full" type="button" onClick={() => setKind(null)}>Back</button>
          </div>
        ) : null}
        {error ? <p className="text-sm font-bold text-[#7a3030]">{error}</p> : null}
      </div>
    </div>
  );
}

export function AddWorkoutButton({
  clientId,
  defaultDate,
  from,
  onSaved,
}: {
  clientId: string;
  defaultDate?: string;
  from: string;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-primary w-full" type="button" onClick={() => setOpen(true)}>
        Add workout
      </button>
      {open ? (
        <ClientWorkoutDialog
          clientId={clientId}
          defaultDate={defaultDate}
          from={from}
          onClose={() => setOpen(false)}
          onSaved={onSaved}
        />
      ) : null}
    </>
  );
}
