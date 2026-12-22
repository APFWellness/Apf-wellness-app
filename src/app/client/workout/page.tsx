"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "@/components/session";
import { ExerciseDemo } from "@/components/exercise-demo";
import { formatRest, playRestChime, RestTimer } from "@/components/rest-timer";
import { api } from "@/lib/api";
import { formatStudioDate } from "@/lib/dates";
import { groupLabel, groupedRuns } from "@/lib/supersets";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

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
type PhaseWorkout = {
  id: string;
  name: string;
  focus: string;
  weekday: number;
  exercise_count: number;
  session_status: string | null;
};
type WorkoutListPayload = {
  program_name: string | null;
  week_number: number;
  phase: { id: string; name: string; starts_on: string | null; ends_on: string | null; note: string } | null;
  workouts: PhaseWorkout[];
};

export default function WorkoutPage() {
  return (
    <Suspense fallback={<p>Loading workouts…</p>}>
      <WorkoutScreen />
    </Suspense>
  );
}

function WorkoutScreen() {
  const search = useSearchParams();
  const workoutId = search.get("workoutId");
  if (!workoutId) return <WorkoutList />;
  return <WorkoutPlayer workoutId={workoutId} clientId={search.get("clientId")} />;
}

function WorkoutList() {
  const { me } = useSession();
  const [data, setData] = useState<WorkoutListPayload | null>(null);
  const [error, setError] = useState("");
  const clientId = me?.prefs.active_client_id;

  useEffect(() => {
    if (!clientId) return;
    void api<WorkoutListPayload>(`/api/client-workouts?clientId=${clientId}`)
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, [clientId]);

  if (error) return <p className="card p-5">{error}</p>;
  if (!data) return <p>Loading workouts…</p>;

  const phaseDates = [data.phase?.starts_on, data.phase?.ends_on]
    .filter(Boolean)
    .map((day) => formatStudioDate(day, "long"))
    .join(" – ");

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Current phase</p>
        <h1 className="display text-4xl">{data.phase?.name ?? "Workouts"}</h1>
        <p className="text-sm text-muted">
          {data.program_name ?? "No program assigned"}
          {phaseDates ? ` · ${phaseDates}` : ""}
          {` · Week ${data.week_number}`}
        </p>
        {data.phase?.note ? <p className="mt-1 text-sm text-muted">{data.phase.note}</p> : null}
      </div>
      {data.workouts.length === 0 && <p className="card p-5">No workouts are in this phase yet.</p>}
      <div className="space-y-3">
        {data.workouts.map((workout) => (
          <article key={workout.id} className="card space-y-3 p-4">
            <div>
              <h2 className="display text-3xl">{workout.name}</h2>
              <p className="text-sm text-muted">
                {WEEKDAYS[(workout.weekday || 1) - 1]} · {workout.exercise_count} exercise{workout.exercise_count === 1 ? "" : "s"}
              </p>
              {workout.focus ? <p className="mt-1 text-sm">{workout.focus}</p> : null}
            </div>
            <Link
              className="btn btn-blush w-full"
              href={`/client/workout?workoutId=${workout.id}${clientId ? `&clientId=${clientId}` : ""}`}
            >
              {workout.session_status === "in_progress" ? "Continue Workout" : workout.session_status === "completed" ? "Open Workout" : "Start Workout"}
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}

function WorkoutPlayer({ workoutId, clientId }: { workoutId: string; clientId: string | null }) {
  const { me } = useSession();
  const trainerPreview = me?.viewer.kind !== "client";
  const activeClientId = clientId || me?.prefs.active_client_id || "";
  const [payload, setPayload] = useState<SessionPayload | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [restDuration, setRestDuration] = useState(60);
  const [restLeft, setRestLeft] = useState(60);
  const [restRunning, setRestRunning] = useState(false);
  const [restDone, setRestDone] = useState(false);
  const [summary, setSummary] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, { weight: string; reps: string }>>({});
  const [extraSets, setExtraSets] = useState<Record<string, number>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (!activeClientId) return;
    setPayload(null);
    setSummary(false);
    setError("");
    void api<SessionPayload>("/api/sessions", {
      method: "POST",
      body: JSON.stringify({ client_id: activeClientId, workout_id: workoutId }),
    })
      .then((session) => {
        setPayload(session);
        if (session.session.status === "completed") setSummary(true);
      })
      .catch((err: Error) => setError(err.message));
  }, [activeClientId, workoutId]);

  useEffect(() => {
    if (!restRunning || restLeft <= 0) return;
    const timer = setTimeout(() => {
      setRestLeft((value) => {
        if (value <= 1) {
          setRestRunning(false);
          setRestDone(true);
          playRestChime();
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [restRunning, restLeft]);

  function chooseRest(seconds: number) {
    const next = Math.max(10, Math.min(300, Math.round(seconds)));
    setRestDuration(next);
    setRestLeft(next);
    setRestRunning(false);
    setRestDone(false);
  }

  function startRest(seconds = restLeft || restDuration) {
    const next = Math.max(1, Math.round(seconds));
    setRestDuration(Math.max(10, Math.min(300, next)));
    setRestLeft(next);
    setRestDone(false);
    setRestRunning(true);
  }

  const back = (
    <Link className="btn btn-ghost" href="/client/workout">
      ← Back to Workouts
    </Link>
  );

  if (!me) return <p>Loading…</p>;
  if (error) {
    return (
      <div className="space-y-3">
        {back}
        <p className="card p-5">{error}</p>
      </div>
    );
  }
  if (!payload) return <p>Loading workout…</p>;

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
    if (move.rest_seconds > 0) startRest(move.rest_seconds);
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
      <div className="space-y-3">
        {back}
        <div className="card space-y-3 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Workout complete</p>
          <h1 className="display text-4xl">{payload.session.workout_name}</h1>
          <p>{completed} sets logged.</p>
          <button className="btn btn-primary" onClick={() => setSummary(false)}>Review sets</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {back}
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Workout player</p>
        <h1 className="display text-3xl">{payload.session.workout_name}</h1>
        <p className="text-sm text-muted">{payload.exercises.length} exercises</p>
      </div>
      <RestTimer
        duration={restDuration}
        remaining={restLeft}
        running={restRunning}
        done={restDone}
        onDuration={chooseRest}
        onStart={() => startRest(restLeft > 0 ? restLeft : restDuration)}
        onPause={() => setRestRunning(false)}
        onReset={() => {
          setRestRunning(false);
          setRestDone(false);
          setRestLeft(restDuration);
        }}
      />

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
                  </p>
                  {move.rest_seconds > 0 ? (
                    <button
                      className="btn btn-ghost mt-2"
                      type="button"
                      onClick={() => startRest(move.rest_seconds)}
                    >
                      Rest {move.rest_label || formatRest(move.rest_seconds)}
                    </button>
                  ) : (
                    <p className="mt-2 text-sm font-bold text-muted">No rest</p>
                  )}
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
