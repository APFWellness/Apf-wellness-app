"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "@/components/session";
import { ExerciseDemo } from "@/components/exercise-demo";
import { formatRest, RestTimer } from "@/components/rest-timer";
import { useRestSession } from "@/components/rest-session";
import { SubstituteExerciseModal, SubstituteScopeDialog } from "@/components/substitute-exercise-modal";
import { MoveNote } from "@/components/move-note";
import { WorkoutCelebrationScreen, type WorkoutCelebration } from "@/components/workout-celebration";
import { api } from "@/lib/api";
import { formatStudioDate } from "@/lib/dates";
import { formatLastSet, formatLastTimeSummary, type LastTime } from "@/lib/lift-history";
import { inferWeightUnit, numericLiftWeight, type WeightUnit } from "@/lib/lift-weight";
import { ExerciseHistorySheet } from "@/components/exercise-history-sheet";
import { LiftGuidance } from "@/components/lift-guidance";
import { prescribedSet, repsSummary, setPlanIsVaried } from "@/lib/set-plan";
import { groupLabel, groupRestSeconds, groupedRuns } from "@/lib/supersets";
import { unlockRestAudio } from "@/lib/rest-audio";
import { releaseScreenWakeLock, requestScreenWakeLock } from "@/lib/wake-lock";
import { AddWorkoutButton } from "@/components/client-workout-dialog";

function SetColumnHeaders() {
  return (
    <div className="hidden gap-2 text-xs font-bold uppercase tracking-[0.12em] text-muted sm:grid sm:grid-cols-[6.5rem_9rem_1fr_minmax(11rem,1.3fr)]">
      <span>Set</span>
      <span>Last</span>
      <span>Reps</span>
      <span>Weight</span>
    </div>
  );
}

function workoutReturn(from: string | null) {
  if (from === "/client") return { href: "/client", label: "← Back to Home" };
  if (from === "/client/schedule") return { href: "/client/schedule", label: "← Back to Schedule" };
  return { href: "/client/workout", label: "← Back to Workouts" };
}

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type Move = {
  id: string;
  exercise_id: string | null;
  exercise_name: string;
  original_exercise_id?: string | null;
  original_exercise_name?: string;
  substituted_from_exercise_name?: string | null;
  substituted?: boolean;
  substitution_scope?: "today" | "program" | null;
  muscle_group?: string;
  cues: string;
  video_url: string | null;
  media_id: string | null;
  sets: number;
  reps: string;
  rest_seconds: number;
  rest_label?: string;
  sets_label?: string;
  set_plan?: { reps: string; rest_seconds: number }[] | string | null;
  group_tag: string | null;
  is_finisher?: boolean;
  last_time?: LastTime | null;
  move_note?: string;
  tracking?: string;
  target_load?: string;
};
type Log = { workout_exercise_id: string; exercise_id?: string; set_number: number; weight: string | number | null; weight_unit?: string | null; reps: number | null; completed: boolean; duration_seconds?: number | null; speed?: string; resistance?: string };
type SetDraft = { weight: string; reps: string; unit: WeightUnit; duration?: string; speed?: string; resistance?: string };
type SessionPayload = {
  session: { id: string; status: string; workout_name: string; notes?: string; started_at?: string; instruction?: string };
  previous_note?: string;
  exercises: Move[];
  logs: Log[];
  previousLogs: Log[];
  celebration?: WorkoutCelebration;
};
type HistoryRow = {
  id: string;
  workout_id: string | null;
  workout_name: string;
  status: string;
  started_at: string;
  substitutions?: { substitute_exercise_name: string; original_exercise_name: string }[];
  kind?: string;
  source?: string;
};
type PhaseWorkout = {
  id: string;
  name: string;
  focus: string;
  weekday: number;
  exercise_count: number;
  session_status: string | null;
  session_id: string | null;
};
type WorkoutListPayload = {
  program_name: string | null;
  week_number: number;
  phase: { id: string; name: string; starts_on: string | null; ends_on: string | null; note: string } | null;
  workouts: PhaseWorkout[];
  client_workouts?: (PhaseWorkout & { scheduled_on?: string | null; source?: string })[];
  active_session?: { id: string; workout_id: string; workout_name: string } | null;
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
  const sessionId = search.get("sessionId");
  const start = search.get("start") === "1";
  if (!sessionId && !start) {
    return (
      <WorkoutPreview
        workoutId={workoutId}
        clientId={search.get("clientId")}
        from={search.get("from")}
      />
    );
  }
  return (
    <WorkoutPlayer
      workoutId={workoutId}
      clientId={search.get("clientId")}
      sessionId={sessionId}
      from={search.get("from")}
    />
  );
}

function SubstituteButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="btn btn-primary shrink-0 px-4"
      type="button"
      onClick={onClick}
    >
      <span aria-hidden="true">⇄</span>
      Substitute
    </button>
  );
}

function WorkoutList() {
  const { me } = useSession();
  const [data, setData] = useState<WorkoutListPayload | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [error, setError] = useState("");
  const clientId = me?.prefs.active_client_id;

  async function load() {
    if (!clientId) return;
    setData(await api<WorkoutListPayload>(`/api/client-workouts?clientId=${clientId}`));
    setHistory(await api<HistoryRow[]>(`/api/sessions?clientId=${clientId}`).catch(() => []));
  }

  useEffect(() => {
    void load().catch((err: Error) => setError(err.message));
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
      {data.active_session ? (
        <section className="card space-y-2 p-4">
          <p className="text-sm">Continue workout shows only the session already in progress.</p>
          <Link className="btn btn-blush w-full" href={`/client/workout?workoutId=${data.active_session.workout_id}&start=1${clientId ? `&clientId=${clientId}` : ""}&from=/client/workout`}>
            Continue {data.active_session.workout_name}
          </Link>
        </section>
      ) : null}
      {clientId ? <AddWorkoutButton clientId={clientId} from="/client/workout" onSaved={() => void load()} /> : null}
      {(data.client_workouts ?? []).length > 0 && (
        <section className="space-y-3">
          <h2 className="display text-2xl">Your workouts</h2>
          {(data.client_workouts ?? []).map((workout) => (
            <article key={workout.id} className="card space-y-3 p-4">
              <div>
                <h3 className="display text-3xl">{workout.name}</h3>
                <p className="text-sm text-muted">
                  Client workout · Strength
                  {workout.scheduled_on ? ` · ${workout.scheduled_on}` : ""}
                  {` · ${workout.exercise_count} exercise${workout.exercise_count === 1 ? "" : "s"}`}
                </p>
              </div>
              <Link
                className="btn btn-blush w-full"
                href={
                  workout.session_status === "in_progress"
                    ? `/client/workout?workoutId=${workout.id}&start=1&clientId=${clientId}&from=/client/workout`
                    : workout.session_status === "completed" && workout.session_id
                      ? `/client/workout?workoutId=${workout.id}&sessionId=${workout.session_id}&clientId=${clientId}&from=/client/workout`
                      : `/client/workout?workoutId=${workout.id}&clientId=${clientId}&from=/client/workout`
                }
              >
                {workout.session_status === "in_progress" ? "Continue Workout" : workout.session_status === "completed" ? "Edit Workout" : "Open Workout"}
              </Link>
              <button
                className="btn btn-ghost w-full"
                type="button"
                onClick={() => {
                  void api(`/api/client-workouts/${workout.id}`, { method: "DELETE" }).then(() => load());
                }}
              >
                Delete workout
              </button>
            </article>
          ))}
        </section>
      )}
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
              href={
                workout.session_status === "in_progress"
                  ? `/client/workout?workoutId=${workout.id}&start=1${clientId ? `&clientId=${clientId}` : ""}&from=/client/workout`
                  : workout.session_status === "completed" && workout.session_id
                    ? `/client/workout?workoutId=${workout.id}&sessionId=${workout.session_id}${clientId ? `&clientId=${clientId}` : ""}&from=/client/workout`
                    : `/client/workout?workoutId=${workout.id}${clientId ? `&clientId=${clientId}` : ""}&from=/client/workout`
              }
              onClick={() => void unlockRestAudio()}
            >
              {data.active_session && data.active_session.workout_id !== workout.id
                ? "View workout"
                : workout.session_status === "in_progress" ? "Continue Workout" : workout.session_status === "completed" ? "Edit Workout" : "Open Workout"}
            </Link>
            {data.active_session && data.active_session.workout_id !== workout.id ? (
              <p className="text-sm text-muted">
                {data.active_session.workout_name} is in progress. You can view this workout, but you cannot start it yet.{" "}
                <Link className="font-bold underline" href={`/client/workout?workoutId=${data.active_session.workout_id}&start=1${clientId ? `&clientId=${clientId}` : ""}&from=/client/workout`}>
                  Return to the active workout
                </Link>
              </p>
            ) : null}
            {workout.session_status === "completed" ? (
              <Link
                className="btn btn-ghost w-full"
                href={`/client/workout?workoutId=${workout.id}${clientId ? `&clientId=${clientId}` : ""}&from=/client/workout`}
                onClick={() => void unlockRestAudio()}
              >
                Start again
              </Link>
            ) : null}
          </article>
        ))}
      </div>
      <section className="card divide-y divide-line">
        <h2 className="display px-4 pt-4 text-2xl">Workout history</h2>
        {history.length === 0 && <p className="p-4 text-muted">No workouts logged yet.</p>}
        {history.map((session) => (
          <Link
            key={`${session.kind ?? "strength"}-${session.id}`}
            className="flex items-center justify-between gap-3 p-4"
            href={
              session.kind === "cardio" || !session.workout_id
                ? "/client/schedule"
                : `/client/workout?workoutId=${session.workout_id}&sessionId=${session.id}${clientId ? `&clientId=${clientId}` : ""}&from=/client/workout`
            }
          >
            <div>
              <p className="font-bold">{session.workout_name}</p>
              <p className="text-sm text-muted">
                {session.source === "client" ? `Client workout · ${session.kind === "cardio" ? "Cardio" : "Strength"} · ` : ""}
                {session.kind === "cardio" ? String(session.started_at).slice(0, 10) : new Date(session.started_at).toLocaleString()}
              </p>
              {(session.substitutions ?? []).map((swap) => (
                <p key={`${swap.substitute_exercise_name}-${swap.original_exercise_name}`} className="text-sm">
                  {swap.substitute_exercise_name} (Substituted for {swap.original_exercise_name})
                </p>
              ))}
            </div>
            <span className="chip bg-cream">{session.status === "completed" ? "Completed" : "In progress"}</span>
          </Link>
        ))}
      </section>
    </div>
  );
}

function WorkoutPreview({
  workoutId,
  clientId,
  from,
}: {
  workoutId: string;
  clientId: string | null;
  from: string | null;
}) {
  const { me } = useSession();
  const backTo = workoutReturn(from);
  const returnTo = backTo.href;
  const trainerPreview = me?.viewer.kind !== "client";
  const activeClientId = clientId || me?.prefs.active_client_id || "";
  const canSubstitute = me?.viewer.kind === "client" || me?.viewer.kind === "trainer";
  const [preview, setPreview] = useState<{ workout: { id: string; name: string; focus: string; instruction?: string }; exercises: Move[] } | null>(null);
  const [error, setError] = useState("");
  const [substituteMove, setSubstituteMove] = useState<Move | null>(null);
  const [pendingChoice, setPendingChoice] = useState<{ exercise_id?: string; custom_name?: string; name?: string } | null>(null);
  const [scopeBusy, setScopeBusy] = useState(false);
  const [scopeError, setScopeError] = useState("");

  useEffect(() => {
    if (!activeClientId) return;
    setPreview(null);
    setError("");
    void api<{ workout: { id: string; name: string; focus: string; instruction?: string }; exercises: Move[] }>(
      `/api/workout-preview?clientId=${activeClientId}&workoutId=${workoutId}`,
    )
      .then(setPreview)
      .catch((err: Error) => setError(err.message));
  }, [activeClientId, workoutId]);

  const back = (
    <Link className="btn btn-ghost" href={returnTo}>
      {backTo.label}
    </Link>
  );

  async function substitute(choice: { exercise_id?: string; custom_name?: string; name?: string }) {
    setPendingChoice(choice);
  }

  async function confirmSubstitute(scope: "today" | "program") {
    if (!substituteMove || !pendingChoice) return;
    setScopeBusy(true);
    setScopeError("");
    try {
      const next = await api<{ workout: { id: string; name: string; focus: string }; exercises: Move[] }>(
        "/api/workout-preview/substitute",
        {
          method: "POST",
          body: JSON.stringify({
            workout_id: workoutId,
            workout_exercise_id: substituteMove.id,
            client_id: activeClientId,
            scope,
            ...pendingChoice,
          }),
        },
      );
      setPreview(next);
      setSubstituteMove(null);
      setPendingChoice(null);
    } catch (err) {
      setScopeError(err instanceof Error ? err.message : "Could not substitute that exercise");
    } finally {
      setScopeBusy(false);
    }
  }

  async function revert(move: Move) {
    const next = await api<{ workout: { id: string; name: string; focus: string }; exercises: Move[] }>(
      "/api/workout-preview/revert",
      {
        method: "POST",
        body: JSON.stringify({ workout_id: workoutId, workout_exercise_id: move.id, client_id: activeClientId }),
      },
    );
    setPreview(next);
  }

  if (!me) return <p>Loading…</p>;
  if (error) {
    return (
      <div className="space-y-3">
        {back}
        <p className="card p-5">{error}</p>
      </div>
    );
  }
  if (!preview) return <p>Loading workout…</p>;

  const startHref = `/client/workout?workoutId=${workoutId}&start=1${activeClientId ? `&clientId=${activeClientId}` : ""}${from ? `&from=${from}` : ""}`;

  return (
    <div className="space-y-4">
      {back}
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Workout preview</p>
        <h1 className="display text-3xl">{preview.workout.name}</h1>
        <p className="text-sm text-muted">{preview.exercises.length} exercises</p>
        {preview.workout.focus ? <p className="mt-1 text-sm">{preview.workout.focus}</p> : null}
        {preview.workout.instruction ? <p className="mt-2 text-sm">{preview.workout.instruction}</p> : null}
        <p className="mt-2 text-sm text-muted">Swap any move before you start. Substitutions carry into the session.</p>
      </div>
      <Link className="btn btn-blush w-full" href={startHref} onClick={() => void unlockRestAudio()}>
        Start Workout
      </Link>
      {activeClientId ? <LiftGuidance clientId={activeClientId} workoutId={workoutId} /> : null}
      {groupedRuns(preview.exercises).map((run, runIndex) => (
        <div key={runIndex} className={run.tag ? "space-y-3 rounded-2xl border-l-4 border-[#c97b7b] bg-[#fbf7f4] p-2" : "space-y-3"}>
          {run.tag ? <p className="px-1 text-xs font-bold uppercase tracking-[0.14em] text-[#9b2c2c]">{groupLabel(run.tag)}</p> : null}
          {run.items.map((move) => (
            <section key={move.id} className="card space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="display text-3xl">{move.exercise_name}</h2>
                  {move.substituted_from_exercise_name ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="chip bg-cream">Substituted for {move.substituted_from_exercise_name}</span>
                      {move.substitution_scope === "program" ? <span className="chip bg-white">Rest of program</span> : null}
                      {canSubstitute ? (
                        <button className="btn btn-ghost" type="button" onClick={() => void revert(move)}>
                          Revert
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                  <p className="text-sm text-muted">
                    {repsSummary(move)}
                    {move.sets_label ? ` · ${move.sets_label}` : ` · ${move.sets} sets`}
                  </p>
                  <p className="mt-1 text-sm font-bold">
                    {move.last_time ? formatLastTimeSummary(move.last_time) : "Last time: no previous log for this exercise."}
                  </p>
                  <MoveNote
                    clientId={activeClientId}
                    exerciseId={move.exercise_id}
                    exerciseName={move.exercise_name}
                    note={move.move_note ?? ""}
                    onSaved={(note) =>
                      setPreview((current) =>
                        current
                          ? {
                              ...current,
                              exercises: current.exercises.map((item) => (item.id === move.id ? { ...item, move_note: note } : item)),
                            }
                          : current,
                      )
                    }
                  />
                </div>
                {canSubstitute ? <SubstituteButton onClick={() => setSubstituteMove(move)} /> : null}
              </div>
              <ExerciseDemo name={move.exercise_name} videoUrl={move.video_url} mediaId={move.media_id} trainer={trainerPreview} />
              {move.cues && <p className="rounded-2xl bg-cream p-3 text-sm">{move.cues}</p>}
            </section>
          ))}
        </div>
      ))}
      {substituteMove && !pendingChoice && (
        <SubstituteExerciseModal
          currentName={substituteMove.exercise_name}
          muscleGroup={substituteMove.muscle_group ?? ""}
          currentExerciseId={substituteMove.exercise_id}
          originalExerciseId={substituteMove.original_exercise_id ?? substituteMove.exercise_id}
          originalExerciseName={
            substituteMove.original_exercise_name ||
            substituteMove.substituted_from_exercise_name ||
            substituteMove.exercise_name
          }
          clientId={activeClientId}
          onClose={() => setSubstituteMove(null)}
          onPick={substitute}
        />
      )}
      {substituteMove && pendingChoice ? (
        <SubstituteScopeDialog
          originalName={
            substituteMove.original_exercise_name ||
            substituteMove.substituted_from_exercise_name ||
            substituteMove.exercise_name
          }
          substituteName={pendingChoice.name || pendingChoice.custom_name || "the selected move"}
          busy={scopeBusy}
          error={scopeError}
          onChoose={(scope) => void confirmSubstitute(scope)}
          onCancel={() => {
            setPendingChoice(null);
            setScopeError("");
            setSubstituteMove(null);
          }}
        />
      ) : null}
    </div>
  );
}

function WorkoutPlayer({
  workoutId,
  clientId,
  sessionId,
  from,
}: {
  workoutId: string;
  clientId: string | null;
  sessionId: string | null;
  from: string | null;
}) {
  const { me } = useSession();
  const router = useRouter();
  const backTo = workoutReturn(from);
  const returnTo = backTo.href;
  const trainerPreview = me?.viewer.kind !== "client";
  const activeClientId = clientId || me?.prefs.active_client_id || "";
  const [payload, setPayload] = useState<SessionPayload | null>(null);
  const rest = useRestSession();
  const restDuration = rest.duration;
  const restLeft = rest.remaining;
  const restRunning = rest.running;
  const restDone = rest.done;
  const activeRestKey = rest.activeKey;
  const [summary, setSummary] = useState(false);
  const [celebration, setCelebration] = useState<WorkoutCelebration | null>(null);
  const [drafts, setDrafts] = useState<Record<string, SetDraft>>({});
  const [extraSets, setExtraSets] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [substituteMove, setSubstituteMove] = useState<Move | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const saveTimers = useRef<Record<string, number>>({});
  const notesTimer = useRef<number | null>(null);
  const canSubstitute = me?.viewer.kind === "client" || me?.viewer.kind === "trainer";
  const [pendingChoice, setPendingChoice] = useState<{ exercise_id?: string; custom_name?: string; name?: string } | null>(null);
  const [scopeBusy, setScopeBusy] = useState(false);
  const [scopeError, setScopeError] = useState("");
  const [historyMove, setHistoryMove] = useState<Move | null>(null);

  useEffect(() => {
    if (!activeClientId) return;
    setPayload(null);
    setSummary(false);
    setError("");
    const request = sessionId
      ? api<SessionPayload>(`/api/sessions/${sessionId}`)
      : api<SessionPayload>("/api/sessions", {
          method: "POST",
          body: JSON.stringify({ client_id: activeClientId, workout_id: workoutId }),
        });
    void request
      .then((session) => {
        setPayload(session);
        setNotes(session.session.notes ?? "");
      })
      .catch((err: Error) => setError(err.message));
  }, [activeClientId, workoutId, sessionId]);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set("workoutId", workoutId);
    if (sessionId) params.set("sessionId", sessionId);
    else params.set("start", "1");
    if (clientId) params.set("clientId", clientId);
    if (from) params.set("from", from);
    rest.attachWorkout(`/client/workout?${params.toString()}`);
    // Attach the current player URL so rest can continue after leaving this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workoutId, sessionId, clientId, from, rest.attachWorkout]);

  useEffect(() => {
    const active = Boolean(payload) && !summary;
    if (!active) {
      void releaseScreenWakeLock();
      return;
    }
    void requestScreenWakeLock();
    function onVisible() {
      if (document.visibilityState === "visible") void requestScreenWakeLock();
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      void releaseScreenWakeLock();
    };
  }, [payload, summary]);

  function chooseRest(seconds: number) {
    rest.chooseDuration(seconds);
  }

  function startRest(seconds = restLeft || restDuration, key: string | null = null) {
    void unlockRestAudio();
    rest.start(seconds, key);
  }

  const back = (
    <Link className="btn btn-ghost" href={returnTo}>
      {backTo.label}
    </Link>
  );

  if (!me) return <p>Loading…</p>;
  if (error) {
    return (
      <div className="space-y-3">
        {back}
        <p className="card p-5">{error}</p>
        <Link className="btn btn-blush w-full" href={`/client/workout?workoutId=${workoutId}&clientId=${activeClientId}&from=/client/workout`}>
          View this workout
        </Link>
      </div>
    );
  }
  if (!payload) return <p>Loading workout…</p>;

  async function persistSet(move: Move, setNumber: number, draft: SetDraft, completed?: boolean) {
    if (!payload) return;
    setSaveState("saving");
    try {
      const next = await api<SessionPayload>(`/api/sessions/${payload.session.id}/sets`, {
        method: "POST",
        body: JSON.stringify({
          workout_exercise_id: move.id,
          set_number: setNumber,
          weight: draft.weight,
          weight_unit: draft.unit,
          reps: draft.reps,
          duration_seconds: draft.duration,
          speed: draft.speed,
          resistance: draft.resistance,
          completed: completed ?? Boolean(draft.weight.trim() && draft.reps.trim()),
        }),
      });
      setPayload(next);
      setSaveState("saved");
    } catch {
      setSaveState("idle");
    }
  }

  function queueSetSave(move: Move, setNumber: number, draft: SetDraft, immediate = false) {
    const key = `${move.id}-${setNumber}`;
    window.clearTimeout(saveTimers.current[key]);
    const run = () => void persistSet(move, setNumber, draft);
    if (immediate) run();
    else saveTimers.current[key] = window.setTimeout(run, 500);
  }

  async function saveNotes(nextNotes = notes) {
    if (!payload) return;
    setSaveState("saving");
    try {
      const next = await api<SessionPayload>(`/api/sessions/${payload.session.id}`, {
        method: "PATCH",
        body: JSON.stringify({ notes: nextNotes }),
      });
      setPayload(next);
      setSaveState("saved");
    } catch (err) {
      setSaveState("idle");
      setError(err instanceof Error ? err.message : "Could not save notes");
    }
  }

  function queueNotesSave(nextNotes: string, immediate = false) {
    if (notesTimer.current) window.clearTimeout(notesTimer.current);
    if (immediate) void saveNotes(nextNotes);
    else notesTimer.current = window.setTimeout(() => void saveNotes(nextNotes), 500);
  }

  async function finish() {
    if (!payload) return;
    await saveNotes();
    const next = await api<SessionPayload>(`/api/sessions/${payload.session.id}/complete`, { method: "POST" });
    setPayload(next);
    rest.stop();
    setCelebration(next.celebration ?? null);
    setSummary(true);
  }

  async function discard() {
    if (!payload) return;
    await api(`/api/sessions/${payload.session.id}`, { method: "DELETE" });
    rest.stop();
    router.push(returnTo);
  }

  async function substitute(choice: { exercise_id?: string; custom_name?: string; name?: string }) {
    setPendingChoice(choice);
  }

  async function confirmSubstitute(scope: "today" | "program") {
    if (!payload || !substituteMove || !pendingChoice) return;
    setScopeBusy(true);
    setScopeError("");
    try {
      const next = await api<SessionPayload>(`/api/sessions/${payload.session.id}/substitute`, {
        method: "POST",
        body: JSON.stringify({ workout_exercise_id: substituteMove.id, scope, ...pendingChoice }),
      });
      setPayload(next);
      setSubstituteMove(null);
      setPendingChoice(null);
    } catch (err) {
      setScopeError(err instanceof Error ? err.message : "Could not substitute that exercise");
    } finally {
      setScopeBusy(false);
    }
  }

  async function revert(move: Move) {
    if (!payload) return;
    const next = await api<SessionPayload>(`/api/sessions/${payload.session.id}/revert-substitute`, {
      method: "POST",
      body: JSON.stringify({ workout_exercise_id: move.id }),
    });
    setPayload(next);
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
          <button className="btn btn-primary" onClick={() => setSummary(false)}>Edit workout</button>
        </div>
        {celebration ? (
          <WorkoutCelebrationScreen
            workoutName={payload.session.workout_name}
            celebration={celebration}
            onDone={() => setCelebration(null)}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {back}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Workout player</p>
            <h1 className="display text-3xl">{payload.session.workout_name}</h1>
            <p className="text-sm text-muted">{payload.exercises.length} exercises</p>
            {payload.session.instruction ? <p className="mt-2 text-sm">{payload.session.instruction}</p> : null}
          </div>
          <p className="pt-1 text-sm font-bold text-muted" aria-live="polite">
            {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : ""}
          </p>
        </div>
        {payload.session.status === "completed" ? (
          <p className="mt-1 text-sm font-bold text-[#2f6f4e]">Submitted workout. Changes save to this same log.</p>
        ) : null}
      </div>
      <RestTimer
        duration={restDuration}
        remaining={restLeft}
        running={restRunning}
        done={restDone}
        onDuration={chooseRest}
        onStart={() => startRest(restLeft > 0 ? restLeft : restDuration)}
        onPause={() => rest.pause()}
        onReset={() => rest.reset()}
      />

      {activeClientId ? <LiftGuidance clientId={activeClientId} workoutId={workoutId} /> : null}
      {groupedRuns(payload.exercises).map((run, runIndex) => {
        const setCountFor = (move: Move) =>
          Math.max(move.sets, extraSets[move.id] ?? 0, ...payload.logs.filter((log) => log.workout_exercise_id === move.id).map((log) => log.set_number), 0);
        const renderSet = (move: Move, setNumber: number, heading?: string) => {
          const logged = payload.logs.find((log) => log.workout_exercise_id === move.id && log.set_number === setNumber);
          const prior = move.last_time?.sets.find((log) => log.set_number === setNumber);
          const key = `${move.id}-${setNumber}`;
          const draft = drafts[key] ?? {
            weight: logged?.weight == null ? "" : String(logged.weight),
            reps: logged?.reps?.toString() ?? "",
            unit: inferWeightUnit(logged?.weight, logged?.weight_unit),
          };
          if (move.tracking === "cardio") {
            const cardio = drafts[key] ?? {
              weight: "",
              reps: "",
              unit: "lb" as WeightUnit,
              duration: logged?.duration_seconds == null ? "" : String(logged.duration_seconds),
              speed: logged?.speed ?? "",
              resistance: logged?.resistance ?? "",
            };
            return (
              <div key={`${move.id}-${setNumber}`} className="grid gap-2 sm:grid-cols-4 sm:items-center">
                <span className="font-bold">{heading ?? `Set ${setNumber}`}</span>
                <input className="field" placeholder="Time (sec)" value={cardio.duration ?? ""} onChange={(e) => {
                  const next = { ...cardio, duration: e.target.value };
                  setDrafts({ ...drafts, [key]: next });
                  queueSetSave(move, setNumber, next);
                }} />
                <input className="field" placeholder="Speed" value={cardio.speed ?? ""} onChange={(e) => {
                  const next = { ...cardio, speed: e.target.value };
                  setDrafts({ ...drafts, [key]: next });
                  queueSetSave(move, setNumber, next);
                }} />
                <input className="field" placeholder="Resistance" value={cardio.resistance ?? ""} onChange={(e) => {
                  const next = { ...cardio, resistance: e.target.value };
                  setDrafts({ ...drafts, [key]: next });
                  queueSetSave(move, setNumber, next);
                }} />
              </div>
            );
          }
          return (
            <div key={`${move.id}-${setNumber}`} className="grid grid-cols-1 gap-2 sm:grid-cols-[6.5rem_9rem_1fr_minmax(11rem,1.3fr)] sm:items-center">
              <span>
                <span className="block font-bold">{heading ?? `Set ${setNumber}`}</span>
                <span className="block text-xs font-bold text-muted">{prescribedSet(move, setNumber).reps}</span>
              </span>
              <span className="text-xs font-bold text-muted">Last {prior ? formatLastSet(prior) : "—"}</span>
              <label className="grid gap-1">
                <span className="text-xs font-bold text-muted sm:hidden">Reps</span>
                <input
                  className="field"
                  inputMode="numeric"
                  placeholder="Reps"
                  aria-label={`${move.exercise_name} set ${setNumber} reps`}
                  value={draft.reps}
                  onChange={(e) => {
                    const next = { ...draft, reps: e.target.value };
                    setDrafts({ ...drafts, [key]: next });
                    queueSetSave(move, setNumber, next);
                  }}
                  onBlur={() => queueSetSave(move, setNumber, draft, true)}
                />
              </label>
              <label className="grid gap-1">
                <span className="text-xs font-bold text-muted sm:hidden">Weight</span>
                <span className="weight-entry">
                  <input
                    className="field"
                    type={draft.unit === "other" ? "text" : "number"}
                    inputMode={draft.unit === "other" ? "text" : "decimal"}
                    step={draft.unit === "other" ? undefined : "any"}
                    placeholder={draft.unit === "other" ? "Other" : "Weight"}
                    aria-label={`${move.exercise_name} set ${setNumber} weight`}
                    value={draft.weight}
                    onChange={(e) => {
                      const next = { ...draft, weight: e.target.value };
                      setDrafts({ ...drafts, [key]: next });
                      queueSetSave(move, setNumber, next);
                    }}
                    onBlur={() => queueSetSave(move, setNumber, draft, true)}
                  />
                  <select
                    className="field"
                    aria-label={`${move.exercise_name} set ${setNumber} weight unit`}
                    value={draft.unit}
                    onChange={(e) => {
                      const unit = inferWeightUnit(draft.weight, e.target.value);
                      const weight = unit === "other" || numericLiftWeight(draft.weight) != null ? draft.weight : "";
                      const next = { ...draft, unit, weight };
                      const updated = { ...drafts, [key]: next };
                      const total = Math.max(move.sets, extraSets[move.id] ?? 0);
                      for (let later = setNumber + 1; later <= total; later += 1) {
                        const laterKey = `${move.id}-${later}`;
                        const laterDraft = updated[laterKey] ?? drafts[laterKey] ?? { weight: "", reps: "", unit };
                        updated[laterKey] = { ...laterDraft, unit, weight: unit === "other" || numericLiftWeight(laterDraft.weight) != null ? laterDraft.weight : "" };
                        queueSetSave(move, later, updated[laterKey], true);
                      }
                      setDrafts(updated);
                      queueSetSave(move, setNumber, next, true);
                    }}
                  >
                    <option value="lb">lb</option>
                    <option value="kg">kg</option>
                    <option value="other">other</option>
                  </select>
                </span>
              </label>
            </div>
          );
        };
        const restButton = (move: Move, label: string, seconds = move.rest_seconds, restLabel = move.rest_label) => {
          if (move.is_finisher || seconds <= 0) return null;
          const key = `${move.id}-${label}`;
          const active = restRunning && activeRestKey === key;
          return (
            <button
              className={`btn w-full ${active ? "btn-primary" : "btn-ghost"}`}
              type="button"
              onClick={() => startRest(seconds, key)}
            >
              {active ? `Resting · ${formatRest(restLeft)}` : `${label} · Rest ${restLabel || formatRest(seconds)}`}
            </button>
          );
        };
        const exerciseHeader = (move: Move) => (
          <section key={move.id} className="card space-y-3 p-4">
            <div className="flex flex-wrap items-start gap-3">
              <ExerciseDemo
                layout="thumb"
                name={move.exercise_name}
                videoUrl={move.video_url}
                mediaId={move.media_id}
                trainer={trainerPreview}
                cues={move.cues}
                onThumbClick={activeClientId ? () => setHistoryMove(move) : undefined}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="display text-3xl">{move.exercise_name}</h2>
                  {canSubstitute ? <SubstituteButton onClick={() => setSubstituteMove(move)} /> : null}
                </div>
                {move.substituted_from_exercise_name ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="chip bg-cream">Substituted for {move.substituted_from_exercise_name}</span>
                    {move.substitution_scope === "program" ? <span className="chip bg-white">Rest of program</span> : null}
                    {canSubstitute ? (
                      <button className="btn btn-ghost" type="button" onClick={() => void revert(move)}>
                        Revert
                      </button>
                    ) : null}
                  </div>
                ) : null}
                <p className="text-sm text-muted">
                  {repsSummary(move)}
                  {move.sets_label ? ` · ${move.sets_label}` : ` · ${move.sets} sets`}
                </p>
                <p className="mt-1 text-sm font-bold">
                  {move.last_time ? formatLastTimeSummary(move.last_time) : "Last time: no previous log for this exercise."}
                </p>
                <MoveNote
                  clientId={activeClientId}
                  exerciseId={move.exercise_id}
                  exerciseName={move.exercise_name}
                  note={move.move_note ?? ""}
                  onSaved={(note) =>
                    setPayload((current) =>
                      current
                        ? {
                            ...current,
                            exercises: current.exercises.map((item) => (item.id === move.id ? { ...item, move_note: note } : item)),
                          }
                        : current,
                    )
                  }
                />
              </div>
            </div>
          </section>
        );

        if (!run.tag) {
          const move = run.items[0];
          const setCount = setCountFor(move);
          const loggedCount = payload.logs.filter((log) => log.workout_exercise_id === move.id && (log.weight != null || log.reps != null)).length;
          return (
            <div key={runIndex} className="space-y-3">
              {exerciseHeader(move)}
              <section className="card space-y-3 p-4">
                <p className="text-sm text-muted">{loggedCount}/{setCount} sets saved</p>
                <SetColumnHeaders />
                {Array.from({ length: setCount }, (_, i) => i + 1).map((setNumber) => (
                  <div key={setNumber} className="space-y-2">
                    {renderSet(move, setNumber)}
                    {restButton(
                      move,
                      `After set ${setNumber}`,
                      prescribedSet(move, setNumber).rest_seconds,
                      setPlanIsVaried(move) ? `${prescribedSet(move, setNumber).rest_seconds} sec` : move.rest_label,
                    )}
                  </div>
                ))}
                <button
                  className="btn btn-ghost w-full"
                  type="button"
                  onClick={() => setExtraSets((current) => ({ ...current, [move.id]: setCount + 1 }))}
                >
                  + Add Set
                </button>
              </section>
            </div>
          );
        }

        const roundCount = Math.max(...run.items.map(setCountFor), 0);
        const lastMove = run.items[run.items.length - 1];
        const finisherGroup = run.items.every((move) => move.is_finisher);
        const roundRestFor = (round: number) => groupRestSeconds(run.tag, prescribedSet(lastMove, round).rest_seconds);
        return (
          <div key={runIndex} className="space-y-3 rounded-2xl border-l-4 border-[#c97b7b] bg-[#fbf7f4] p-2">
            <p className="px-1 text-xs font-bold uppercase tracking-[0.14em] text-[#9b2c2c]">{groupLabel(run.tag)}</p>
            {run.items.map((move) => {
              const setCount = setCountFor(move);
              const loggedCount = payload.logs.filter((log) => log.workout_exercise_id === move.id && (log.weight != null || log.reps != null)).length;
              return (
                <section key={move.id} className="card space-y-2 p-3">
                  <div className="flex items-start gap-3">
                    <ExerciseDemo
                      layout="thumb"
                      name={move.exercise_name}
                      videoUrl={move.video_url}
                      mediaId={move.media_id}
                      trainer={trainerPreview}
                      cues={move.cues}
                      onThumbClick={activeClientId ? () => setHistoryMove(move) : undefined}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="display text-2xl">{move.exercise_name}</h2>
                        {canSubstitute ? <SubstituteButton onClick={() => setSubstituteMove(move)} /> : null}
                      </div>
                      {move.substituted_from_exercise_name ? (
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="chip bg-cream">Substituted for {move.substituted_from_exercise_name}</span>
                          {move.substitution_scope === "program" ? <span className="chip bg-white">Rest of program</span> : null}
                          {canSubstitute ? (
                            <button className="btn btn-ghost" type="button" onClick={() => void revert(move)}>
                              Revert
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                      <p className="text-sm font-bold">
                        {move.last_time ? formatLastTimeSummary(move.last_time) : "Last time: no previous log for this exercise."}
                      </p>
                      <MoveNote
                        clientId={activeClientId}
                        exerciseId={move.exercise_id}
                        exerciseName={move.exercise_name}
                        note={move.move_note ?? ""}
                        onSaved={(note) =>
                          setPayload((current) =>
                            current
                              ? {
                                  ...current,
                                  exercises: current.exercises.map((item) => (item.id === move.id ? { ...item, move_note: note } : item)),
                                }
                              : current,
                          )
                        }
                      />
                      <p className="text-xs text-muted">{loggedCount}/{setCount} sets saved</p>
                    </div>
                  </div>
                  <button
                    className="btn btn-ghost w-full"
                    type="button"
                    onClick={() => setExtraSets((current) => ({ ...current, [move.id]: setCount + 1 }))}
                  >
                    + Add Set
                  </button>
                </section>
              );
            })}
            {Array.from({ length: roundCount }, (_, i) => i + 1).map((round) => (
              <section key={round} className="card space-y-3 p-3">
                <p className="text-sm font-bold">Set {round}</p>
                <SetColumnHeaders />
                {run.items
                  .filter((move) => setCountFor(move) >= round)
                  .map((move) => (
                    <div key={move.id} className="space-y-1">
                      {renderSet(move, round, move.exercise_name)}
                    </div>
                  ))}
                {finisherGroup
                  ? null
                  : restButton(
                      lastMove,
                      `After set ${round}`,
                      roundRestFor(round),
                      lastMove.rest_label || (roundRestFor(round) ? `${roundRestFor(round)} sec` : undefined),
                    )}
              </section>
            ))}
          </div>
        );
      })}

      <label className="card grid gap-2 p-4 text-sm font-bold">
        Notes
        {payload.previous_note ? (
          <p className="rounded-2xl bg-cream p-3 text-sm font-normal">
            Last workout note: {payload.previous_note}
          </p>
        ) : null}
        <textarea
          className="field min-h-20"
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            queueNotesSave(e.target.value);
          }}
          onBlur={() => queueNotesSave(notes, true)}
          placeholder="How the workout felt"
        />
      </label>

      <button className="btn btn-blush w-full" type="button" onClick={() => void finish()}>
        {payload.session.status === "completed" ? "Save workout" : "Finish workout"}
      </button>
      {historyMove && activeClientId ? (
        <ExerciseHistorySheet
          clientId={activeClientId}
          exerciseId={historyMove.exercise_id ?? undefined}
          name={historyMove.exercise_name}
          onClose={() => setHistoryMove(null)}
        />
      ) : null}
      {payload.session.status === "in_progress" && me.viewer.kind === "client" ? (
        <button className="btn btn-ghost w-full" type="button" onClick={() => setConfirmDiscard(true)}>
          Discard Workout
        </button>
      ) : null}
      {substituteMove && !pendingChoice && (
        <SubstituteExerciseModal
          currentName={substituteMove.exercise_name}
          muscleGroup={substituteMove.muscle_group ?? ""}
          currentExerciseId={substituteMove.exercise_id}
          originalExerciseId={substituteMove.original_exercise_id ?? substituteMove.exercise_id}
          originalExerciseName={
            substituteMove.original_exercise_name ||
            substituteMove.substituted_from_exercise_name ||
            substituteMove.exercise_name
          }
          clientId={activeClientId}
          onClose={() => setSubstituteMove(null)}
          onPick={substitute}
        />
      )}
      {substituteMove && pendingChoice ? (
        <SubstituteScopeDialog
          originalName={
            substituteMove.original_exercise_name ||
            substituteMove.substituted_from_exercise_name ||
            substituteMove.exercise_name
          }
          substituteName={pendingChoice.name || pendingChoice.custom_name || "the selected move"}
          busy={scopeBusy}
          error={scopeError}
          onChoose={(scope) => void confirmSubstitute(scope)}
          onCancel={() => {
            setPendingChoice(null);
            setScopeError("");
            setSubstituteMove(null);
          }}
        />
      ) : null}
      {confirmDiscard && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="card w-full max-w-md space-y-3 p-4">
            <h2 className="display text-2xl">Discard this workout?</h2>
            <p>Unsaved sets won&apos;t be recorded.</p>
            <button className="btn btn-primary w-full" type="button" onClick={() => void discard()}>Discard workout</button>
            <button className="btn btn-ghost w-full" type="button" onClick={() => setConfirmDiscard(false)}>Keep logging</button>
          </div>
        </div>
      )}
    </div>
  );
}
