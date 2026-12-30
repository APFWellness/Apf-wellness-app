"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatCardioSet, formatLoggedSet } from "@/lib/lift-weight";

type HistorySession = {
  logged_on: string;
  tracking: string;
  sets: { set_number: number; reps: number | null; weight: string | null; weight_unit: string | null; duration_seconds: number | null; speed: string; resistance: string }[];
};

export function ExerciseHistory({ clientId, exerciseId, name }: { clientId: string; exerciseId?: string; name: string }) {
  const [rows, setRows] = useState<HistorySession[] | null>(null);

  useEffect(() => {
    const params = new URLSearchParams({ clientId, name });
    if (exerciseId) params.set("exerciseId", exerciseId);
    void api<HistorySession[]>(`/api/exercise-history?${params.toString()}`).then(setRows).catch(() => setRows([]));
  }, [clientId, exerciseId, name]);

  if (!rows) return <p className="text-sm text-muted">Loading history…</p>;
  if (rows.length === 0) return <p className="text-sm text-muted">No earlier logs for this exercise.</p>;
  return (
    <div className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">History</p>
      {rows.map((row) => (
        <div key={`${row.logged_on}-${row.sets[0]?.set_number ?? 0}`} className="rounded-2xl bg-cream p-3 text-sm">
          <p className="font-bold">{row.logged_on}</p>
          {row.sets.map((set) => (
            <p key={set.set_number}>
              Set {set.set_number}: {row.tracking === "cardio" ? formatCardioSet(set) : formatLoggedSet(set.reps, set.weight, set.weight_unit)}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}
