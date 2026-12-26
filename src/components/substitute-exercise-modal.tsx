"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

export type LibraryExercise = {
  id: string | null;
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
  originalExerciseId,
  originalExerciseName,
  clientId,
  onClose,
  onPick,
}: {
  currentName: string;
  muscleGroup: string;
  currentExerciseId: string | null;
  originalExerciseId: string | null;
  originalExerciseName: string;
  clientId?: string | null;
  onClose: () => void;
  onPick: (choice: { exercise_id?: string; custom_name?: string; name?: string }) => Promise<void>;
}) {
  const [suggested, setSuggested] = useState<LibraryExercise[]>([]);
  const [recent, setRecent] = useState<LibraryExercise[]>([]);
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
    const params = new URLSearchParams();
    if (originalExerciseId) params.set("original_exercise_id", originalExerciseId);
    if (originalExerciseName) params.set("original_exercise_name", originalExerciseName);
    if (clientId) params.set("client_id", clientId);
    void api<LibraryExercise[]>(`/api/exercise-substitutes?${params.toString()}`)
      .then((rows) =>
        setRecent(
          rows.filter((row) => {
            if (row.id && row.id === currentExerciseId) return false;
            if (row.id && originalExerciseId && row.id === originalExerciseId) return false;
            if (row.name.toLowerCase() === currentName.toLowerCase()) return false;
            if (row.name.toLowerCase() === originalExerciseName.toLowerCase()) return false;
            return true;
          }),
        ),
      )
      .catch((err: Error) => setError(err.message));
  }, [originalExerciseId, originalExerciseName, currentExerciseId, currentName, clientId]);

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

  const recentIds = useMemo(() => new Set(recent.map((row) => row.id).filter(Boolean)), [recent]);
  const recentNames = useMemo(() => new Set(recent.map((row) => row.name.toLowerCase())), [recent]);
  const visibleRecent = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recent;
    return recent.filter((row) => row.name.toLowerCase().includes(q));
  }, [query, recent]);
  const visibleSuggested = useMemo(
    () => suggested.filter((row) => !(row.id && recentIds.has(row.id)) && !recentNames.has(row.name.toLowerCase())),
    [suggested, recentIds, recentNames],
  );

  async function choose(choice: { exercise_id?: string; custom_name?: string; name?: string }) {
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
        onClick={() =>
          void choose(exercise.id ? { exercise_id: exercise.id, name: exercise.name } : { custom_name: exercise.name, name: exercise.name })
        }
      >
        <span>
          <span className="block font-bold">{exercise.name}</span>
          <span className="text-xs text-muted">
            {exercise.muscle_group || (exercise.id ? "" : "Custom exercise")}
            {exercise.equipment ? ` · ${exercise.equipment}` : ""}
          </span>
        </span>
        <span className={`chip ${hasDemo(exercise) ? "bg-white" : "bg-white text-muted"}`}>
          {hasDemo(exercise) ? "Demo video" : exercise.id ? "No demo" : "Custom"}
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
            <p className="text-sm text-muted">Replace {originalExerciseName || currentName} without changing the coach&apos;s program.</p>
          </div>
          <button className="btn btn-ghost" type="button" onClick={onClose}>Close</button>
        </div>
        {error ? <p className="text-sm font-bold text-[#9b2c2c]">{error}</p> : null}

        <section className="space-y-2">
          <input
            className="field"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search exercises"
            aria-label="Search the full exercise library"
            autoFocus
          />
          {visibleRecent.length > 0 ? (
            <div className="space-y-2">
              <h3 className="font-bold">Recently picked</h3>
              {visibleRecent.map((exercise) => (
                <ExerciseRow key={`recent-${exercise.id ?? exercise.name}`} exercise={exercise} />
              ))}
            </div>
          ) : null}
          {query.trim() && results.length === 0 ? <p className="text-sm text-muted">No matching exercises.</p> : null}
          {results
            .filter((exercise) => !(exercise.id && recentIds.has(exercise.id)))
            .map((exercise) => (
              <ExerciseRow key={`search-${exercise.id ?? exercise.name}`} exercise={exercise} />
            ))}
        </section>

        {!query.trim() ? (
          <section className="space-y-2">
            <h3 className="font-bold">Suggested Alternatives</h3>
            {visibleSuggested.length === 0 ? (
              <p className="text-sm text-muted">No same-muscle alternatives in the library yet. Search above or enter a custom name.</p>
            ) : (
              visibleSuggested.map((exercise) => <ExerciseRow key={exercise.id ?? exercise.name} exercise={exercise} />)
            )}
          </section>
        ) : null}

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
            onClick={() => void choose({ custom_name: customName.trim(), name: customName.trim() })}
          >
            Use custom exercise
          </button>
        </section>
      </div>
    </div>
  );
}

export function SubstituteScopeDialog({
  originalName,
  substituteName,
  busy,
  error,
  onChoose,
  onCancel,
}: {
  originalName: string;
  substituteName: string;
  busy: boolean;
  error: string;
  onChoose: (scope: "today" | "program") => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={onCancel}>
      <div
        className="card w-full max-w-lg space-y-4 p-5"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-labelledby="substitute-scope-title"
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Substitution</p>
          <h2 id="substitute-scope-title" className="display text-3xl">Where should this change apply?</h2>
          <p className="mt-2 text-sm text-muted">
            Use {substituteName} instead of {originalName}.
          </p>
        </div>
        {error ? <p className="text-sm font-bold text-[#9b2c2c]">{error}</p> : null}
        <button className="btn btn-primary w-full" type="button" disabled={busy} onClick={() => onChoose("today")}>
          Today only
        </button>
        <p className="-mt-2 text-center text-xs text-muted">Change it in this workout only.</p>
        <button className="btn btn-blush w-full" type="button" disabled={busy} onClick={() => onChoose("program")}>
          Rest of their program
        </button>
        <p className="-mt-2 text-center text-xs text-muted">
          Use it in this workout and later times this move appears in this client&apos;s program.
        </p>
        <button className="btn btn-ghost w-full" type="button" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
