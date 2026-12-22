"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/components/session";
import { ExerciseDemo } from "@/components/exercise-demo";
import { api } from "@/lib/api";
import { groupLabel, groupedRuns } from "@/lib/supersets";

type Move = {
  id: string;
  exercise_id: string;
  exercise_name: string;
  cues: string;
  video_url: string | null;
  media_id: string | null;
  sets: number;
  reps: string;
  rest_seconds: number;
  rest_label?: string;
  sets_label?: string;
  group_tag: string | null;
};
type Log = { workout_exercise_id: string; exercise_id?: string; set_number: number; weight: number | null; reps: number | null; completed: boolean };
type SessionPayload = {
  session: { id: string; status: string; workout_name: string };
  exercises: Move[];
  logs: Log[];
  previousLogs: Log[];
};

export default function WorkoutPlayerPage() {
  const { me } = useSession();
  const trainerPreview = me?.viewer.kind !== "client";
  const [payload, setPayload] = useState<SessionPayload | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [restLeft, setRestLeft] = useState(0);
  const [restFor, setRestFor] = useState<string | null>(null);
  const [summary, setSummary] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, { weight: string; reps: string }>>({});
  const [extraSets, setExtraSets] = useState<Record<string, number>>({});
  const [empty, setEmpty] = useState(false);

  async function boot() {
    if (!me?.prefs.active_client_id) return;
    const today = await api<{ client: { id: string }; workout: { id: string } | null }>(
      `/api/today?clientId=${me.prefs.active_client_id}`,
    );
    if (!today.workout) {
      setPayload(null);
      setEmpty(true);
      return;
    }
    setEmpty(false);
    const session = await api<SessionPayload>("/api/sessions", {
      method: "POST",
      body: JSON.stringify({ client_id: today.client.id, workout_id: today.workout.id }),
    });
    setPayload(session);
    if (session.session.status === "completed") setSummary(true);
  }

  useEffect(() => {
    void boot();
  }, [me?.prefs.active_client_id]);

  useEffect(() => {
    if (restLeft <= 0) return;
    const timer = setTimeout(() => setRestLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [restLeft]);

  if (!me) return <p>Loading…</p>;
  if (empty || !payload) return <p className="card p-5">No workout is scheduled for this client today.</p>;

  async function logSet(move: Move, setNumber: number) {
    if (!payload) return;
    const key = `${move.id}-${setNumber}`;
    const draft = drafts[key] ?? { weight: "", reps: "" };
    const next = await api<SessionPayload>(`/api/sessions/${payload.session.id}/sets`, {
      method: "POST",
      body: JSON.stringify({
        workout_exercise_id: move.id,
        set_number: setNumber,
        weight: draft.weight,
        reps: draft.reps,
        completed: true,
      }),
    });
    setPayload(next);
    if (move.rest_seconds > 0) {
      setRestFor(move.id);
      setRestLeft(move.rest_seconds);
    }
  }

  async function finish() {
    if (!payload) return;
    const next = await api<SessionPayload>(`/api/sessions/${payload.session.id}/complete`, { method: "POST" });
    setPayload(next);
    setSummary(true);
  }

  if (summary) {
    const completed = payload.logs.filter((log) => log.completed).length;
    return (
      <div className="card space-y-3 p-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Workout complete</p>
        <h1 className="display text-4xl">{payload.session.workout_name}</h1>
        <p>{completed} sets logged.</p>
        <button className="btn btn-primary" onClick={() => setSummary(false)}>Review sets</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Workout player</p>
        <h1 className="display text-3xl">{payload.session.workout_name}</h1>
        <p className="text-sm text-muted">{payload.exercises.length} exercises</p>
      </div>

      {groupedRuns(payload.exercises).map((run, runIndex) => (
        <div key={runIndex} className={run.tag ? "space-y-3 rounded-2xl border-l-4 border-[#c97b7b] bg-[#fbf7f4] p-2" : "space-y-3"}>
          {run.tag ? <p className="px-1 text-xs font-bold uppercase tracking-[0.14em] text-[#9b2c2c]">{groupLabel(run.tag)}</p> : null}
          {run.items.map((move) => {
            const loggedCount = payload.logs.filter((log) => log.workout_exercise_id === move.id && log.completed).length;
            const setCount = Math.max(move.sets, extraSets[move.id] ?? 0, ...payload.logs.filter((log) => log.workout_exercise_id === move.id).map((log) => log.set_number), 0);
            const open = openId === move.id;
            const previous = payload.previousLogs.filter(
              (log) => log.workout_exercise_id === move.id || log.exercise_id === move.exercise_id,
            );
            return (
              <section key={move.id} className="card space-y-3 p-4">
                <div>
                  <h2 className="display text-3xl">{move.exercise_name}</h2>
                  <p className="text-sm text-muted">
                    {move.reps}
                    {move.sets_label ? ` · ${move.sets_label}` : ` · ${move.sets} sets`}
                    {move.rest_label ? ` · ${move.rest_label}` : move.rest_seconds ? ` · ${move.rest_seconds}s rest` : ""}
                  </p>
                </div>
                <ExerciseDemo name={move.exercise_name} videoUrl={move.video_url} mediaId={move.media_id} trainer={trainerPreview} />
                {move.cues && <p className="rounded-2xl bg-cream p-3 text-sm">{move.cues}</p>}
                <button
                  className="tap flex w-full items-center justify-between rounded-2xl bg-cream px-4 py-3 text-left font-bold"
                  type="button"
                  onClick={() => setOpenId(open ? null : move.id)}
                >
                  <span>Log weight & reps {open ? "▴" : "▾"}</span>
                  <span className="text-sm text-muted">{loggedCount}/{setCount} {loggedCount >= setCount && setCount > 0 ? "logged" : "sets logged"}</span>
                </button>
                {open && (
                  <div className="space-y-3">
                    {restFor === move.id && restLeft > 0 && (
                      <div className="rounded-[20px] bg-[#111111] p-4 text-center text-white">
                        <p className="text-xs uppercase tracking-[0.16em] text-blush">Rest</p>
                        <p className="display text-4xl text-white">{restLeft}s</p>
                        <button className="btn btn-blush mt-3" type="button" onClick={() => setRestLeft(0)}>Skip rest</button>
                      </div>
                    )}
                    <p className="text-sm text-muted">
                      Previous: {previous.length ? previous.map((log) => `${log.weight ?? "—"} lb × ${log.reps ?? "—"}`).join(" · ") : "No previous session for this exercise."}
                    </p>
                    {Array.from({ length: setCount }, (_, i) => i + 1).map((setNumber) => {
                      const logged = payload.logs.find((log) => log.workout_exercise_id === move.id && log.set_number === setNumber);
                      const prior = previous.find((log) => log.set_number === setNumber);
                      const key = `${move.id}-${setNumber}`;
                      const draft = drafts[key] ?? {
                        weight: logged?.weight?.toString() ?? "",
                        reps: logged?.reps?.toString() ?? "",
                      };
                      return (
                        <div key={setNumber} className="space-y-1">
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[48px_1fr_1fr_auto] sm:items-center">
                            <span className="font-bold">Set {setNumber}</span>
                            <input
                              className="field"
                              inputMode="decimal"
                              placeholder="Weight (lb)"
                              aria-label={`Set ${setNumber} weight in pounds`}
                              value={draft.weight}
                              onChange={(e) => setDrafts({ ...drafts, [key]: { ...draft, weight: e.target.value } })}
                            />
                            <input
                              className="field"
                              inputMode="numeric"
                              placeholder="Reps"
                              aria-label={`Set ${setNumber} reps`}
                              value={draft.reps}
                              onChange={(e) => setDrafts({ ...drafts, [key]: { ...draft, reps: e.target.value } })}
                            />
                            <button className={`btn ${logged?.completed ? "btn-blush" : "btn-primary"}`} type="button" onClick={() => void logSet(move, setNumber)}>
                              {logged?.completed ? "Saved" : "Log"}
                            </button>
                          </div>
                          {prior && (
                            <p className="text-xs text-muted sm:pl-12">Last time: {prior.weight ?? "—"} lb × {prior.reps ?? "—"}</p>
                          )}
                        </div>
                      );
                    })}
                    <button
                      className="btn btn-ghost w-full"
                      type="button"
                      onClick={() => setExtraSets((current) => ({ ...current, [move.id]: setCount + 1 }))}
                    >
                      + Add Set
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ))}

      <button className="btn btn-blush w-full" type="button" onClick={() => void finish()}>Finish workout</button>
    </div>
  );
}
