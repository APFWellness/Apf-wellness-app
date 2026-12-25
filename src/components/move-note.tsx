"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

export function MoveNote({
  clientId,
  exerciseId,
  exerciseName,
  note,
  onSaved,
}: {
  clientId: string;
  exerciseId: string | null;
  exerciseName: string;
  note: string;
  onSaved?: (note: string) => void;
}) {
  const [saved, setSaved] = useState(note);
  const [draft, setDraft] = useState(note);
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const timer = useRef<number | null>(null);
  const latest = useRef(note);

  useEffect(() => {
    setSaved(note);
    setDraft(note);
    latest.current = note;
    setEditing(false);
    setStatus("idle");
  }, [exerciseId, exerciseName]);

  useEffect(() => {
    if (editing) return;
    setSaved(note);
    setDraft(note);
    latest.current = note;
  }, [note, editing]);

  async function persist(next: string) {
    const trimmed = next.trim();
    if (trimmed === saved.trim()) {
      setStatus(trimmed ? "saved" : "idle");
      return;
    }
    setStatus("saving");
    try {
      const result = await api<{ note: string }>("/api/move-notes", {
        method: "POST",
        body: JSON.stringify({
          client_id: clientId,
          exercise_id: exerciseId,
          exercise_name: exerciseName,
          note: trimmed,
        }),
      });
      setSaved(result.note);
      latest.current = result.note;
      onSaved?.(result.note);
      setStatus("saved");
    } catch {
      setStatus("idle");
    }
  }

  function queue(next: string, immediate = false) {
    latest.current = next;
    if (timer.current) window.clearTimeout(timer.current);
    if (immediate) void persist(next);
    else timer.current = window.setTimeout(() => void persist(next), 500);
  }

  if (!clientId) return null;

  if (!editing && !saved) {
    return (
      <button
        className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-muted"
        type="button"
        onClick={() => setEditing(true)}
      >
        <span aria-hidden="true">＋</span> Exercise note
      </button>
    );
  }

  if (!editing) {
    return (
      <button
        className="mt-2 block w-full rounded-2xl bg-cream px-3 py-2 text-left text-sm"
        type="button"
        onClick={() => setEditing(true)}
      >
        <span className="font-bold">Exercise note: </span>
        {saved}
      </button>
    );
  }

  return (
    <div className="mt-2 space-y-1">
      <label className="grid gap-1 text-sm font-bold">
        Exercise note
        <input
          className="field"
          value={draft}
          autoFocus
          placeholder="Machine height, seat pin, cable notch"
          aria-label={`${exerciseName} exercise note`}
          onChange={(event) => {
            const next = event.target.value;
            setDraft(next);
            queue(next);
          }}
          onBlur={() => {
            queue(draft, true);
            if (!draft.trim()) setEditing(false);
          }}
        />
      </label>
      <div className="flex items-center gap-2">
        <button
          className="btn btn-ghost"
          type="button"
          onClick={() => {
            setDraft("");
            queue("", true);
            setEditing(false);
          }}
        >
          Clear
        </button>
        <button
          className="btn btn-ghost"
          type="button"
          onClick={() => {
            queue(draft, true);
            setEditing(false);
          }}
        >
          Done
        </button>
        <p className="text-xs font-bold text-muted" aria-live="polite">
          {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : ""}
        </p>
      </div>
    </div>
  );
}
