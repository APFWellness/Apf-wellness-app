"use client";

import { useEffect, useState } from "react";
import { AddMeasurementModal } from "@/components/add-measurement-modal";
import { api } from "@/lib/api";
import { studioToday } from "@/lib/dates";

const RATINGS = [
  ["energy", "Energy"],
  ["sleep_quality", "Sleep Quality"],
  ["stress_level", "Stress Level"],
  ["workout_consistency", "Workout Consistency"],
  ["nutrition_adherence", "Nutrition Adherence"],
] as const;

type RatingKey = (typeof RATINGS)[number][0];

export type CheckInSubmission = {
  id: string;
  scheduled_on: string;
  submitted_on: string;
  energy: number;
  sleep_quality: number;
  stress_level: number;
  workout_consistency: number;
  nutrition_adherence: number;
  wins: string;
  challenges: string;
  recovery: string;
  focus: string;
  title?: string | null;
};

export function CheckInFormModal({
  clientId,
  seriesId,
  scheduledOn,
  readOnly = false,
  submission,
  onClose,
  onSaved,
}: {
  clientId: string;
  seriesId?: string | null;
  scheduledOn?: string;
  readOnly?: boolean;
  submission?: CheckInSubmission | null;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const [date, setDate] = useState(submission?.submitted_on || scheduledOn || studioToday());
  const [ratings, setRatings] = useState<Record<RatingKey, number>>({
    energy: submission?.energy ?? 0,
    sleep_quality: submission?.sleep_quality ?? 0,
    stress_level: submission?.stress_level ?? 0,
    workout_consistency: submission?.workout_consistency ?? 0,
    nutrition_adherence: submission?.nutrition_adherence ?? 0,
  });
  const [wins, setWins] = useState(submission?.wins ?? "");
  const [challenges, setChallenges] = useState(submission?.challenges ?? "");
  const [recovery, setRecovery] = useState(submission?.recovery ?? "");
  const [focus, setFocus] = useState(submission?.focus ?? "");
  const [status, setStatus] = useState({ weight_logged: false, measurements_logged: false });
  const [measureOpen, setMeasureOpen] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadStatus(nextDate = date) {
    const rows = await api<{ weight_logged: boolean; measurements_logged: boolean }[]>(
      `/api/check-ins?clientId=${clientId}&date=${nextDate}`,
    );
    if (rows[0]) setStatus(rows[0]);
    else {
      const stats = await api<{ logged_on: string; weight: number | null; waist_in?: number | null }[]>(`/api/stats?clientId=${clientId}`);
      const row = stats.find((item) => String(item.logged_on).slice(0, 10) === nextDate);
      setStatus({
        weight_logged: row?.weight != null,
        measurements_logged: Boolean(row && (row.waist_in != null || row.weight != null)),
      });
    }
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !measureOpen) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [measureOpen, onClose]);

  useEffect(() => {
    void loadStatus(date).catch(() => undefined);
  }, [clientId, date]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api("/api/check-in-submissions", {
        method: "POST",
        body: JSON.stringify({
          client_id: clientId,
          series_id: seriesId,
          scheduled_on: scheduledOn || date,
          submitted_on: date,
          ...ratings,
          wins,
          challenges,
          recovery,
          focus,
        }),
      });
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that check-in");
    } finally {
      setSaving(false);
    }
  }

  const logged = status.weight_logged && status.measurements_logged;

  return (
    <>
      <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={onClose}>
        <form
          className="card max-h-[90dvh] w-full max-w-lg space-y-3 overflow-y-auto p-4"
          onClick={(event) => event.stopPropagation()}
          onSubmit={(event) => void save(event)}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="display text-2xl">Accountability Check-In</h2>
            <button className="btn btn-ghost" type="button" onClick={onClose}>Close</button>
          </div>
          <label className="grid gap-1 text-sm font-bold">
            Check-in date
            <input className="field" type="date" value={date} disabled={readOnly} onChange={(e) => setDate(e.target.value)} />
          </label>
          <div className="rounded-2xl bg-cream p-3">
            <p className="text-sm font-bold">
              {logged ? "Today’s weight and measurements are logged." : "Weight and measurements are not fully logged yet."}
            </p>
            <p className="text-sm text-muted">
              Weight: {status.weight_logged ? "logged" : "not yet"} · Measurements: {status.measurements_logged ? "logged" : "not yet"}
            </p>
            {!readOnly && !logged && (
              <button className="btn btn-blush mt-2 w-full" type="button" onClick={() => setMeasureOpen(true)}>
                Log Measurements & Weight
              </button>
            )}
          </div>
          {RATINGS.map(([key, label]) => (
            <div key={key}>
              <p className="text-sm font-bold">{label}</p>
              <div className="mt-1 flex gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    className={`btn flex-1 ${ratings[key] === value ? "btn-primary" : "btn-ghost"}`}
                    type="button"
                    disabled={readOnly}
                    onClick={() => setRatings({ ...ratings, [key]: value })}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <label className="grid gap-1 text-sm font-bold">
            Wins / What went well?
            <textarea className="field min-h-20" value={wins} disabled={readOnly} onChange={(e) => setWins(e.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Challenges or obstacles?
            <textarea className="field min-h-20" value={challenges} disabled={readOnly} onChange={(e) => setChallenges(e.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            How are your body, joints, and recovery feeling?
            <textarea className="field min-h-20" value={recovery} disabled={readOnly} onChange={(e) => setRecovery(e.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Focus for next week / Questions for your coach?
            <textarea className="field min-h-20" value={focus} disabled={readOnly} onChange={(e) => setFocus(e.target.value)} />
          </label>
          {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
          {!readOnly && (
            <button className="btn btn-primary w-full" type="submit" disabled={saving}>
              {saving ? "Saving…" : "Submit check-in"}
            </button>
          )}
        </form>
      </div>
      {measureOpen && (
        <AddMeasurementModal
          clientId={clientId}
          date={date}
          onClose={() => setMeasureOpen(false)}
          onSaved={() => {
            setMeasureOpen(false);
            void loadStatus(date);
          }}
        />
      )}
    </>
  );
}
