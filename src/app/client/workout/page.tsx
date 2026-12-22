"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "@/components/session";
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
  target_load: string;
  target_rpe: string;
  rest_seconds: number;
  rest_label?: string;
  sets_label?: string;
  group_tag: string | null;
};
type Log = { workout_exercise_id: string; exercise_id?: string; set_number: number; weight: number | null; reps: number | null; completed: boolean };
type SessionPayload = {
  session: { id: string; status: string; workout_name: string; focus: string; started_at?: string };
  exercises: Move[];
  logs: Log[];
  previousLogs: Log[];
};

export default function WorkoutPlayerPage() {
  const { me } = useSession();
  const [payload, setPayload] = useState<SessionPayload | null>(null);
  const [index, setIndex] = useState(0);
  const [restLeft, setRestLeft] = useState(0);
  const [summary, setSummary] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, { weight: string; reps: string }>>({});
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

  const move = payload?.exercises[index];
  const previous = useMemo(() => {
    if (!payload || !move) return [];
    return payload.previousLogs.filter(
      (log) => log.workout_exercise_id === move.id || log.exercise_id === move.exercise_id,
    );
  }, [payload, move]);

  if (!me) return <p>Loading…</p>;
  if (empty || !payload) return <p className="card p-5">No workout is scheduled for this client today.</p>;

  async function logSet(setNumber: number) {
    if (!payload || !move) return;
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
    if (move.rest_seconds > 0) setRestLeft(move.rest_seconds);
  }

  async function finish() {
    if (!payload) return;
    const next = await api<SessionPayload>(`/api/sessions/${payload.session.id}/complete`, { method: "POST" });
    setPayload(next);
    setSummary(true);
  }

  if (summary) {
    const completed = payload.logs.filter((log) => log.completed).length;
    const exercisesDone = payload.exercises.filter((exercise) => {
      const logged = payload.logs.filter((log) => log.workout_exercise_id === exercise.id && log.completed).length;
      return logged >= exercise.sets;
    }).length;
    return (
      <div className="card space-y-3 p-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Workout complete</p>
        <h1 className="display text-4xl">{payload.session.workout_name}</h1>
        <p>{exercisesDone} of {payload.exercises.length} exercises finished · {completed} sets logged.</p>
        <button className="btn btn-primary" onClick={() => setSummary(false)}>Review sets</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Workout player</p>
        <h1 className="display text-3xl">{payload.session.workout_name}</h1>
        <p className="text-sm text-muted">{payload.exercises.length} exercises in order</p>
      </div>
      {restLeft > 0 && (
        <div className="rounded-[20px] bg-[#111111] p-5 text-center text-white">
          <p className="text-xs uppercase tracking-[0.16em] text-blush">Rest</p>
          <p className="display text-5xl text-white">{restLeft}s</p>
          <button className="btn btn-blush mt-3" onClick={() => setRestLeft(0)}>Skip rest</button>
        </div>
      )}

      <section className="card space-y-2 p-4">
        <h2 className="display text-2xl">Today&apos;s exercises</h2>
        {groupedRuns(payload.exercises).map((run, runIndex) => (
          <div key={runIndex} className={run.tag ? "rounded-2xl border-l-4 border-[#c97b7b] bg-[#fbf7f4] p-2" : ""}>
            {run.tag ? <p className="mb-2 px-1 text-xs font-bold uppercase tracking-[0.14em] text-[#9b2c2c]">{groupLabel(run.tag)}</p> : null}
            <div className="space-y-2">
              {run.items.map((exercise) => {
                const exerciseIndex = payload.exercises.findIndex((item) => item.id === exercise.id);
                const logged = payload.logs.filter((log) => log.workout_exercise_id === exercise.id && log.completed).length;
                return (
                  <button
                    key={exercise.id}
                    className={`tap flex w-full items-center justify-between rounded-2xl px-3 py-3 text-left ${exerciseIndex === index ? "bg-charcoal text-white" : "bg-cream"}`}
                    onClick={() => setIndex(exerciseIndex)}
                  >
                    <span className="font-bold">{exerciseIndex + 1}. {exercise.exercise_name}</span>
                    <span className="text-xs">{logged}/{exercise.sets}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {move && (
        <section className="card space-y-3 p-4">
          {move.group_tag ? <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9b2c2c]">{groupLabel(move.group_tag)}</p> : null}
          <h2 className="display text-3xl">{move.exercise_name}</h2>
          <p className="text-sm">
            {move.reps}
            {move.sets_label && !/set/i.test(move.reps) ? ` · ${move.sets_label} sets` : !move.sets_label && !/set/i.test(move.reps) ? ` · ${move.sets} sets` : ""}
            {move.rest_label ? ` · ${move.rest_label}` : move.rest_seconds ? ` · ${move.rest_seconds}s rest` : " · rest not listed"}
          </p>
          {move.video_url ? (
            <div className="overflow-hidden rounded-2xl bg-black">
              {youtubeEmbed(move.video_url) ? (
                <iframe className="aspect-video w-full" src={youtubeEmbed(move.video_url)} title={move.exercise_name} allowFullScreen />
              ) : (
                <video className="w-full" controls src={move.video_url} />
              )}
            </div>
          ) : move.media_id ? (
            <video className="w-full rounded-2xl" controls src={`/api/media/${move.media_id}`} />
          ) : (
            <div className="rounded-2xl bg-cream p-4 text-sm text-muted">No demo video on file for this exercise.</div>
          )}
          <p className="rounded-2xl bg-cream p-3 text-sm">{move.cues || "No cue listed in Trainerize."}</p>
          <p className="text-sm text-muted">
            Previous: {previous.length ? previous.map((log) => `${log.weight ?? "—"} lb × ${log.reps ?? "—"}`).join(" · ") : "No previous session for this exercise."}
          </p>
          {Array.from({ length: move.sets }, (_, i) => i + 1).map((setNumber) => {
            const logged = payload.logs.find((log) => log.workout_exercise_id === move.id && log.set_number === setNumber);
            const key = `${move.id}-${setNumber}`;
            const draft = drafts[key] ?? {
              weight: logged?.weight?.toString() ?? "",
              reps: logged?.reps?.toString() ?? "",
            };
            return (
              <div key={setNumber} className="grid grid-cols-[48px_1fr_1fr_auto] items-center gap-2">
                <span className="font-bold">Set {setNumber}</span>
                <input
                  className="field"
                  inputMode="decimal"
                  placeholder="lb"
                  value={draft.weight}
                  onChange={(e) => setDrafts({ ...drafts, [key]: { ...draft, weight: e.target.value } })}
                />
                <input
                  className="field"
                  inputMode="numeric"
                  placeholder="reps"
                  value={draft.reps}
                  onChange={(e) => setDrafts({ ...drafts, [key]: { ...draft, reps: e.target.value } })}
                />
                <button className={`btn ${logged?.completed ? "btn-blush" : "btn-primary"}`} onClick={() => void logSet(setNumber)}>
                  {logged?.completed ? "Saved" : "Log"}
                </button>
              </div>
            );
          })}
        </section>
      )}
      <div className="flex gap-2">
        <button className="btn btn-ghost flex-1" disabled={index === 0} onClick={() => setIndex((value) => value - 1)}>Previous</button>
        {index < payload.exercises.length - 1 ? (
          <button className="btn btn-primary flex-1" onClick={() => setIndex((value) => value + 1)}>Next exercise</button>
        ) : (
          <button className="btn btn-blush flex-1" onClick={() => void finish()}>Finish workout</button>
        )}
      </div>
    </div>
  );
}

function youtubeEmbed(url: string) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host !== "youtube.com" && host !== "m.youtube.com" && host !== "youtu.be") return "";
    const id = host === "youtu.be" ? parsed.pathname.slice(1) : parsed.searchParams.get("v");
    return id && /^[\w-]{6,}$/.test(id) ? `https://www.youtube.com/embed/${id}` : "";
  } catch {
    return "";
  }
}
