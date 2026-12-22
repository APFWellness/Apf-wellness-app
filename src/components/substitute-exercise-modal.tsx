"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

export type LibraryExercise = {
  id: string;
  name: string;
  muscle_group: string;
  equipment: string;
  cues: string;
  video_url: string | null;
  media_id: string | null;
};

function hasDemo(exercise: LibraryExercise) {
  return Boolean(exercise.video_url || exercise.media_id);
}

export function SubstituteExerciseModal({
  currentName,
  muscleGroup,
  currentExerciseId,
  onClose,
  onPick,
}: {
  currentName: string;
  muscleGroup: string;
  currentExerciseId: string | null;
  onClose: () => void;
  onPick: (choice: { exercise_id?: string; custom_name?: string }) => Promise<void>;
}) {
  const [suggested, setSuggested] = useState<LibraryExercise[]>([]);
  const [results, setResults] = useState<LibraryExercise[]>([]);
  const [query, setQuery] = useState("");
  const [customName, setCustomName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const muscle = muscleGroup.split("·")[0]?.trim() || muscleGroup;
    const params = new URLSearchParams();
    if (muscle) params.set("muscle", muscle);
    params.set("limit", "24");
    void api<LibraryExercise[]>(`/api/exercises?${params.toString()}`)
      .then((rows) => setSuggested(rows.filter((row) => row.id !== currentExerciseId && row.name !== currentName).slice(0, 12)))
      .catch((err: Error) => setError(err.message));
  }, [muscleGroup, currentExerciseId, currentName]);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ q, limit: "40" });
      void api<LibraryExercise[]>(`/api/exercises?${params.toString()}`)
        .then((rows) => setResults(rows.filter((row) => row.id !== currentExerciseId)))
        .catch((err: Error) => setError(err.message));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, currentExerciseId]);

  const suggestedIds = useMemo(() => new Set(suggested.map((row) => row.id)), [suggested]);

  async function choose(choice: { exercise_id?: string; custom_name?: string }) {
    setBusy(true);
    setError("");
    try {
      await onPick(choice);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not substitute that exercise");
      setBusy(false);
    }
  }

  function ExerciseRow({ exercise }: { exercise: LibraryExercise }) {
    return (
      <button
        className="flex w-full items-start justify-between gap-3 rounded-2xl bg-cream px-3 py-3 text-left"
        type="button"
        disabled={busy}
        onClick={() => void choose({ exercise_id: exercise.id })}
      >
        <span>
          <span className="block font-bold">{exercise.name}</span>
          <span className="text-xs text-muted">
            {exercise.muscle_group}
            {exercise.equipment ? ` · ${exercise.equipment}` : ""}
          </span>
        </span>
        <span className={`chip ${hasDemo(exercise) ? "bg-white" : "bg-white text-muted"}`}>
          {hasDemo(exercise) ? "Demo video" : "No demo"}
        </span>
      </button>
    );
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      onClick={onClose}
    >
      <div
        className="card max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto p-4"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-labelledby="substitute-title"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">This session only</p>
            <h2 id="substitute-title" className="display text-3xl">Substitute</h2>
            <p className="text-sm text-muted">Replace {currentName} without changing the coach&apos;s program.</p>
          </div>
          <button className="btn btn-ghost" type="button" onClick={onClose}>Close</button>
        </div>
        {error ? <p className="text-sm font-bold text-[#9b2c2c]">{error}</p> : null}

        <section className="space-y-2">
          <h3 className="font-bold">Suggested Alternatives</h3>
          {suggested.length === 0 ? (
            <p className="text-sm text-muted">No same-muscle alternatives in the library yet. Search below or enter a custom name.</p>
          ) : (
            suggested.map((exercise) => <ExerciseRow key={exercise.id} exercise={exercise} />)
          )}
        </section>

        <section className="space-y-2">
          <h3 className="font-bold">Search Full Exercise Library</h3>
          <input
            className="field"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search exercises"
            aria-label="Search the full exercise library"
          />
          {query.trim() && results.length === 0 ? <p className="text-sm text-muted">No matching exercises.</p> : null}
          {results.map((exercise) => (
            <ExerciseRow key={`${suggestedIds.has(exercise.id) ? "dup-" : ""}${exercise.id}`} exercise={exercise} />
          ))}
        </section>

        <section className="space-y-2">
          <h3 className="font-bold">Custom Exercise Name</h3>
          <input
            className="field"
            value={customName}
            onChange={(event) => setCustomName(event.target.value)}
            placeholder="Exercise not in the library"
            aria-label="Custom exercise name"
          />
          <button
            className="btn btn-primary w-full"
            type="button"
            disabled={busy || !customName.trim()}
            onClick={() => void choose({ custom_name: customName.trim() })}
          >
            Use custom exercise
          </button>
        </section>
      </div>
    </div>
  );
}
