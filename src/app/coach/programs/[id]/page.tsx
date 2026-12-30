"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { parseSetPlan, resizeSetPlan, setPlanIsVaried, type SetPlanItem } from "@/lib/set-plan";
import { groupLabel, groupedRuns } from "@/lib/supersets";
import { MoveNote } from "@/components/move-note";
import { moveNoteKey } from "@/lib/move-notes";

type Exercise = { id: string; name: string };
type Move = {
  id: string;
  exercise_id: string;
  exercise_name: string;
  sets: number;
  reps: string;
  target_load: string;
  target_rpe: string;
  rest_seconds: number;
  rest_label?: string;
  sets_label?: string;
  set_plan?: SetPlanItem[] | string | null;
  is_finisher: boolean;
  group_tag: string | null;
  sort_order: number;
};
type Workout = {
  id: string;
  phase_id: string | null;
  week_number: number;
  day_number: number;
  weekday: number;
  name: string;
  focus: string;
  exercises: Move[];
};
type Phase = { id: string; name: string; phase_number: number; duration_weeks: number; note: string; starts_on?: string | null; ends_on?: string | null };
type ProgramPayload = {
  program: {
    id: string;
    name: string;
    description: string;
    days_per_week: number;
    duration_weeks: number;
    current_phase_id: string | null;
    optional_saturday: string;
    program_kind?: string;
  };
  phases: Phase[];
  workouts: Workout[];
  assigned: { id: string; name: string; current_week?: number }[];
  calendar?: { weekday: number; label: string; workout_name: string | null }[];
};
type Progression = {
  workout: { id: string; name: string };
  weeks: number[];
  rows: {
    sort_order: number;
    exercise_name: string;
    group_tag: string | null;
    cells: Record<string, { id: string; sets: number; reps: string; rest_seconds: number } | null>;
  }[];
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function swap<T>(items: T[], from: number, to: number) {
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

function MoveTargets({ move, onSave }: { move: Move; onSave: (move: Move) => Promise<void> }) {
  const varied = setPlanIsVaried(move);
  const [bySet, setBySet] = useState(varied);
  const [plan, setPlan] = useState<SetPlanItem[]>(() =>
    resizeSetPlan(parseSetPlan(move.set_plan), move.sets, move.reps, move.rest_seconds),
  );

  useEffect(() => {
    setBySet(setPlanIsVaried(move));
    setPlan(resizeSetPlan(parseSetPlan(move.set_plan), move.sets, move.reps, move.rest_seconds));
  }, [move]);

  async function saveShared(patch: Partial<Move>) {
    await onSave({ ...move, ...patch, set_plan: [] });
  }

  async function savePlan(next: SetPlanItem[]) {
    setPlan(next);
    await onSave({
      ...move,
      sets: next.length,
      reps: next[0]?.reps ?? move.reps,
      rest_seconds: next[0]?.rest_seconds ?? move.rest_seconds,
      set_plan: next,
    });
  }

  return (
    <div className="mt-2 space-y-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <input
          className="field"
          type="number"
          defaultValue={move.sets}
          aria-label="Sets"
          onBlur={(e) => {
            const sets = Math.max(1, Number(e.target.value) || 1);
            if (bySet) void savePlan(resizeSetPlan(plan, sets, move.reps, move.rest_seconds));
            else void saveShared({ sets });
          }}
        />
        {!bySet ? (
          <>
            <input className="field" defaultValue={move.reps} aria-label="Reps or time" onBlur={(e) => void saveShared({ reps: e.target.value })} />
            <input className="field" type="number" defaultValue={move.rest_seconds} aria-label="Rest seconds" onBlur={(e) => void saveShared({ rest_seconds: Number(e.target.value) })} />
          </>
        ) : (
          <p className="self-center text-xs text-muted sm:col-span-2">Reps and rest are set for each set below.</p>
        )}
        <p className="self-center text-xs text-muted">
          {move.sets_label ? `${move.sets_label} · ` : ""}
          {bySet ? plan.map((item) => item.reps).join(" / ") : move.reps}
          {move.rest_label && !bySet ? ` · ${move.rest_label}` : move.rest_seconds ? ` · ${bySet ? "rest by set" : `${move.rest_seconds}s rest`}` : " · rest not listed"}
        </p>
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
        <input
          type="checkbox"
          checked={bySet}
          onChange={(event) => {
            const checked = event.target.checked;
            setBySet(checked);
            if (checked) {
              const next = resizeSetPlan(parseSetPlan(move.set_plan), move.sets, move.reps, move.rest_seconds);
              setPlan(next);
            } else {
              void saveShared({ reps: plan[0]?.reps ?? move.reps, rest_seconds: plan[0]?.rest_seconds ?? move.rest_seconds });
            }
          }}
        />
        Set reps and rest by set
      </label>
      {bySet ? (
        <div className="space-y-2">
          {plan.map((item, index) => (
            <div key={`${move.id}-set-${index + 1}`} className="grid grid-cols-[4.5rem_1fr_1fr] items-center gap-2">
              <p className="text-sm font-bold">Set {index + 1}</p>
              <input
                className="field"
                defaultValue={item.reps}
                aria-label={`${move.exercise_name} set ${index + 1} reps`}
                onBlur={(e) => {
                  const next = plan.map((row, rowIndex) => (rowIndex === index ? { ...row, reps: e.target.value.trim() || row.reps } : row));
                  void savePlan(next);
                }}
              />
              <input
                className="field"
                type="number"
                defaultValue={item.rest_seconds}
                aria-label={`${move.exercise_name} set ${index + 1} rest seconds`}
                onBlur={(e) => {
                  const next = plan.map((row, rowIndex) =>
                    rowIndex === index ? { ...row, rest_seconds: Math.max(0, Number(e.target.value) || 0) } : row,
                  );
                  void savePlan(next);
                }}
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default function ProgramBuilderPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<ProgramPayload | null>(null);
  const [phaseId, setPhaseId] = useState("");
  const [week, setWeek] = useState(1);
  const [openWorkout, setOpenWorkout] = useState("");
  const [subscribeNote, setSubscribeNote] = useState("");
  const [lengthUnit, setLengthUnit] = useState("weeks");
  const [lengthValue, setLengthValue] = useState("4");
  const [customEnd, setCustomEnd] = useState("");
  const [library, setLibrary] = useState<Exercise[]>([]);
  const [clients, setClients] = useState<{ id: string; name: string }[]>([]);
  const [clientId, setClientId] = useState("");
  const [exerciseId, setExerciseId] = useState("");
  const [libraryQuery, setLibraryQuery] = useState("");
  const [workoutName, setWorkoutName] = useState("");
  const [phaseName, setPhaseName] = useState("");
  const [phaseWeeks, setPhaseWeeks] = useState(4);
  const [loadPrograms, setLoadPrograms] = useState<{ id: string; name: string; program_kind?: string }[]>([]);
  const [loadProgramId, setLoadProgramId] = useState("");
  const [loadPhaseId, setLoadPhaseId] = useState("");
  const [loadPhases, setLoadPhases] = useState<{ id: string; name: string }[]>([]);
  const [draftWorkouts, setDraftWorkouts] = useState<{ source_workout_id: string; name: string; weekday: number }[]>([]);
  const [phaseDays, setPhaseDays] = useState<Record<number, number>>({});
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [progression, setProgression] = useState<Progression | null>(null);
  const [moveNotes, setMoveNotes] = useState<Record<string, string>>({});
  const opened = useRef(false);

  async function load() {
    const payload = await api<ProgramPayload>(`/api/programs/${params.id}`);
    setData(payload);
    setLengthValue(String(payload.program.duration_weeks || 4));
    const current = payload.program.current_phase_id || payload.phases[0]?.id || "";
    setPhaseId((value) => value || current);
    if (!opened.current) {
      opened.current = true;
      const assignedWeek = payload.assigned[0]?.current_week;
      if (assignedWeek) setWeek(assignedWeek);
    }
    setLibrary(await api<Exercise[]>("/api/exercises"));
    const noteClientId = payload.program.program_kind === "client" ? payload.assigned[0]?.id : "";
    if (noteClientId) {
      const saved = await api<{ notes: { note_key: string; note: string }[] }>(`/api/move-notes?clientId=${noteClientId}`);
      setMoveNotes(Object.fromEntries(saved.notes.map((row) => [row.note_key, row.note])));
    } else {
      setMoveNotes({});
    }
    const roster = await api<{ id: string; name: string }[]>("/api/clients");
    setClients(roster);
    setClientId((value) => value || roster[0]?.id || "");
    setLoadPrograms(await api<{ id: string; name: string; program_kind?: string }[]>("/api/programs?kind=all"));
  }

  useEffect(() => {
    void load();
  }, [params.id]);

  const phase = data?.phases.find((item) => item.id === phaseId) ?? data?.phases[0];
  const phaseWorkouts = useMemo(
    () => (data?.workouts ?? []).filter((workout) => !phase || workout.phase_id === phase.id),
    [data, phase],
  );
  const weeks = useMemo(
    () => [...new Set(phaseWorkouts.map((workout) => workout.week_number))].sort((a, b) => a - b),
    [phaseWorkouts],
  );

  useEffect(() => {
    if (weeks.length && !weeks.includes(week)) setWeek(weeks[0]);
  }, [weeks, week]);

  const weekWorkouts = phaseWorkouts.filter((workout) => workout.week_number === week);

  if (!data) return <p>Loading program…</p>;

  async function saveMove(move: Move) {
    await api(`/api/workout-exercises/${move.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        sets: move.sets,
        reps: move.reps,
        target_load: move.target_load,
        target_rpe: move.target_rpe,
        rest_seconds: move.rest_seconds,
        is_finisher: move.is_finisher,
        set_plan: move.set_plan ?? [],
      }),
    });
    await load();
  }

  function toggle(workoutId: string, moveId: string) {
    setSelected((current) => {
      const list = current[workoutId] ?? [];
      return {
        ...current,
        [workoutId]: list.includes(moveId) ? list.filter((id) => id !== moveId) : [...list, moveId],
      };
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{data.program.program_kind === "client" ? "Client program" : "Master program"}</p>
        <h1 className="display text-4xl">{data.program.name}</h1>
        <p className="mt-2 text-muted">{data.program.description || "No program notes yet."}</p>
      </div>

      <section className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {data.phases.map((item) => (
            <button
              key={item.id}
              className={`btn ${item.id === phase?.id ? "btn-primary" : "btn-ghost"}`}
              onClick={() => {
                setPhaseId(item.id);
                const first = data.workouts.find((workout) => workout.phase_id === item.id);
                if (first) setWeek(first.week_number);
              }}
            >
              {item.name}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">
          {phase ? `${phase.name} · ${phase.duration_weeks} weeks` : "No phase yet"}
          {phase?.note ? ` · ${phase.note}` : ""}
        </p>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const payload = draftWorkouts.length
              ? {
                  name: phaseName || undefined,
                  duration_weeks: phaseWeeks,
                  workouts: draftWorkouts.map((workout) => ({
                    source_workout_id: workout.source_workout_id,
                    name: workout.name,
                    weekday: workout.weekday,
                  })),
                }
              : { name: phaseName || undefined, duration_weeks: phaseWeeks };
            void api(`/api/programs/${params.id}/phases`, {
              method: "POST",
              body: JSON.stringify(payload),
            }).then(() => {
              setPhaseName("");
              setPhaseId("");
              setDraftWorkouts([]);
              setLoadProgramId("");
              return load();
            });
          }}
        >
          <div className="grid gap-2 sm:grid-cols-[1fr_120px_auto]">
            <input className="field" placeholder="New phase name" value={phaseName} onChange={(e) => setPhaseName(e.target.value)} />
            <input className="field" type="number" min={1} max={12} value={phaseWeeks} onChange={(e) => setPhaseWeeks(Number(e.target.value))} aria-label="Phase duration in weeks" />
            <button className="btn btn-blush" type="submit">+ Add Phase</button>
          </div>
          <label className="grid gap-1 text-sm font-bold">
            Load from Program
            <select
              className="field"
              value={loadProgramId}
              onChange={(event) => {
                const id = event.target.value;
                setLoadProgramId(id);
                setLoadPhaseId("");
                setDraftWorkouts([]);
                if (!id) {
                  setLoadPhases([]);
                  return;
                }
                void api<{ phases: { id: string; name: string }[]; workouts: { id: string; name: string; weekday: number; phase_id: string | null; week_number: number }[] }>(`/api/programs/${id}`).then((payload) => {
                  setLoadPhases(payload.phases);
                  const phase = payload.phases.at(-1);
                  setLoadPhaseId(phase?.id ?? "");
                  const weeks = payload.workouts.filter((workout) => !phase || workout.phase_id === phase.id);
                  const latestWeek = Math.max(0, ...weeks.map((workout) => workout.week_number));
                  setDraftWorkouts(
                    weeks
                      .filter((workout) => workout.week_number === latestWeek)
                      .map((workout) => ({ source_workout_id: workout.id, name: workout.name, weekday: workout.weekday })),
                  );
                });
              }}
            >
              <option value="">Copy the previous phase</option>
              {loadPrograms.map((program) => (
                <option key={program.id} value={program.id}>
                  {program.name}{program.program_kind === "client" ? " · client" : " · master"}
                </option>
              ))}
            </select>
          </label>
          {loadPhases.length > 1 && (
            <select
              className="field"
              value={loadPhaseId}
              onChange={(event) => {
                const phaseId = event.target.value;
                setLoadPhaseId(phaseId);
                void api<{ workouts: { id: string; name: string; weekday: number; phase_id: string | null; week_number: number }[] }>(`/api/programs/${loadProgramId}`).then((payload) => {
                  const weeks = payload.workouts.filter((workout) => workout.phase_id === phaseId);
                  const latestWeek = Math.max(0, ...weeks.map((workout) => workout.week_number));
                  setDraftWorkouts(
                    weeks
                      .filter((workout) => workout.week_number === latestWeek)
                      .map((workout) => ({ source_workout_id: workout.id, name: workout.name, weekday: workout.weekday })),
                  );
                });
              }}
            >
              {loadPhases.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          )}
          {draftWorkouts.map((workout, index) => (
            <div key={`${workout.source_workout_id}-${index}`} className="rounded-2xl bg-cream p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold">{workout.name}</p>
                <div className="flex gap-2">
                  <button className="btn btn-ghost" type="button" disabled={index === 0} onClick={() => setDraftWorkouts((current) => swap(current, index, index - 1))}>Up</button>
                  <button className="btn btn-ghost" type="button" disabled={index === draftWorkouts.length - 1} onClick={() => setDraftWorkouts((current) => swap(current, index, index + 1))}>Down</button>
                  <button className="btn btn-ghost" type="button" onClick={() => setDraftWorkouts((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {WEEKDAYS.map((label, dayIndex) => {
                  const weekday = dayIndex + 1;
                  return (
                    <button
                      key={label}
                      className={`btn ${workout.weekday === weekday ? "btn-primary" : "btn-ghost"}`}
                      type="button"
                      onClick={() => setDraftWorkouts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, weekday } : item))}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </form>
      </section>

      <div className="card flex flex-wrap items-end gap-2 p-4">
        <label className="grid flex-1 gap-1 text-sm font-bold">
          Assign to client
          <select className="field" value={clientId} onChange={(e) => setClientId(e.target.value)}>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>{client.name}</option>
            ))}
          </select>
        </label>
        <button
          className="btn btn-primary"
          onClick={() =>
            void api(`/api/programs/${params.id}/assign`, {
              method: "POST",
              body: JSON.stringify({ client_id: clientId, current_week: week }),
            }).then(load)
          }
        >
          Assign
        </button>
      </div>
      <div className="card grid gap-2 p-4">
        <p className="text-sm font-bold">Subscribe client</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <select className="field" value={lengthUnit} onChange={(e) => setLengthUnit(e.target.value)}>
            <option value="weeks">Weeks</option>
            <option value="months">Months</option>
            <option value="custom">Custom end date</option>
          </select>
          {lengthUnit === "custom" ? (
            <input className="field" type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
          ) : (
            <input className="field" value={lengthValue} onChange={(e) => setLengthValue(e.target.value)} />
          )}
          <button
            className="btn btn-blush"
            type="button"
            onClick={() => {
              const body = {
                client_id: clientId,
                length: Number(lengthValue) || (data?.program.duration_weeks ?? 4),
                length_unit: lengthUnit === "custom" ? "weeks" : lengthUnit,
                ends_on: lengthUnit === "custom" ? customEnd : undefined,
              };
              void api(`/api/programs/${params.id}/subscribe`, { method: "POST", body: JSON.stringify(body) })
                .then(() => setSubscribeNote("Client subscribed."))
                .catch(async (err: Error) => {
                  if (!err.message.includes("overlaps")) {
                    setSubscribeNote(err.message);
                    return;
                  }
                  if (window.confirm(err.message)) {
                    await api(`/api/programs/${params.id}/subscribe`, { method: "POST", body: JSON.stringify({ ...body, confirm_overlap: true }) });
                    setSubscribeNote("Client subscribed.");
                  } else {
                    setSubscribeNote("Subscription cancelled.");
                  }
                });
            }}
          >
            Subscribe
          </button>
        </div>
        {subscribeNote ? <p className="text-sm">{subscribeNote}</p> : null}
      </div>
      <p className="text-sm text-muted">
        {data.program.program_kind === "client"
          ? `Assigned: ${data.assigned.map((client) => client.name).join(", ") || "None yet"}`
          : "Assigning this master program gives the client a personal copy. Edits to that copy stay on the client profile."}
      </p>
      {data.program.program_kind === "client" && data.assigned[0] && (
        <Link className="btn btn-ghost" href={`/coach/clients/${data.assigned[0].id}`}>Back to {data.assigned[0].name}</Link>
      )}

      <section className="card p-4">
        <h2 className="display text-2xl">Weekly schedule</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-7">
          {WEEKDAYS.map((label, index) => {
            const weekday = index + 1;
            const workout = weekWorkouts.find((item) => item.weekday === weekday);
            const note = data.calendar?.find((item) => item.weekday === weekday);
            const optional = weekday === 6 && data.program.optional_saturday;
            return (
              <div key={label} className="rounded-2xl bg-cream p-3">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
                <p className="mt-1 text-sm font-bold">{workout?.name ?? note?.label ?? (optional || "Rest")}</p>
                {workout && note?.label && note.label !== workout.name ? <p className="mt-1 text-xs text-muted">{note.label}</p> : null}
              </div>
            );
          })}
        </div>
        {phase && (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-bold">Phase days</p>
            {weekWorkouts.map((workout) => (
              <div key={workout.id} className="flex flex-wrap items-center gap-2">
                <span className="min-w-40 text-sm font-bold">{workout.name}</span>
                {WEEKDAYS.map((label, dayIndex) => {
                  const weekday = dayIndex + 1;
                  const selectedDay = phaseDays[workout.day_number] ?? workout.weekday;
                  return (
                    <button
                      key={label}
                      className={`btn ${selectedDay === weekday ? "btn-primary" : "btn-ghost"}`}
                      type="button"
                      onClick={() => setPhaseDays((current) => ({ ...current, [workout.day_number]: weekday }))}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            ))}
            <button
              className="btn btn-primary"
              type="button"
              onClick={() =>
                void api(`/api/programs/${params.id}/phase-days`, {
                  method: "POST",
                  body: JSON.stringify({
                    phase_id: phase.id,
                    assignments: weekWorkouts.map((workout) => ({
                      day_number: workout.day_number,
                      weekday: phaseDays[workout.day_number] ?? workout.weekday,
                    })),
                  }),
                }).then(() => {
                  setPhaseDays({});
                  return load();
                })
              }
            >
              Save phase days
            </button>
          </div>
        )}
      </section>

      <div className="flex gap-2 overflow-x-auto">
        {weeks.map((number, index) => (
          <button key={number} className={`btn shrink-0 whitespace-nowrap ${week === number ? "btn-primary" : "btn-ghost"}`} onClick={() => setWeek(number)}>
            Week {index + 1}
          </button>
        ))}
      </div>

      <form
        className="card flex flex-col gap-2 p-4 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          void api(`/api/programs/${params.id}/workouts`, {
            method: "POST",
            body: JSON.stringify({
              name: workoutName,
              phase_id: phase?.id,
              week_number: week,
              day_number: weekWorkouts.length + 1,
              weekday: Math.min(weekWorkouts.length + 1, 7),
              focus: "Coach-built session",
            }),
          }).then(() => {
            setWorkoutName("");
            return load();
          });
        }}
      >
        <input className="field" placeholder="Add workout to this week" value={workoutName} onChange={(e) => setWorkoutName(e.target.value)} required />
        <button className="btn btn-blush" type="submit">Add workout</button>
      </form>

      {weekWorkouts.map((workout) => (
        <section key={workout.id} className="card space-y-3 p-4">
          <div className="flex items-start justify-between gap-3">
            <button className="text-left" type="button" onClick={() => setOpenWorkout((current) => current === workout.id ? "" : workout.id)}>
              <h2 className="display text-2xl">{workout.name}</h2>
              <p className="text-sm text-muted">{workout.weekday ? WEEKDAYS[workout.weekday - 1] : "Unscheduled"} · {workout.focus}</p>
            </button>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                className="btn btn-ghost"
                onClick={() => void api<Progression>(`/api/workouts/${workout.id}/progression`).then(setProgression)}
              >
                Progression
              </button>
              <button className="btn btn-ghost" onClick={() => void api(`/api/workouts/${workout.id}`, { method: "DELETE" }).then(load)}>
                Remove
              </button>
            </div>
          </div>

          {openWorkout === workout.id ? <>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn btn-primary"
              onClick={() => {
                const ids = selected[workout.id] ?? [];
                if (ids.length < 2) return;
                void api(`/api/workouts/${workout.id}/group`, {
                  method: "POST",
                  body: JSON.stringify({ ids, kind: "superset" }),
                }).then(() => {
                  setSelected((current) => ({ ...current, [workout.id]: [] }));
                  return load();
                });
              }}
            >
              Group superset
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => {
                const ids = selected[workout.id] ?? [];
                if (ids.length < 2) return;
                void api(`/api/workouts/${workout.id}/group`, {
                  method: "POST",
                  body: JSON.stringify({ ids, kind: "circuit" }),
                }).then(() => {
                  setSelected((current) => ({ ...current, [workout.id]: [] }));
                  return load();
                });
              }}
            >
              Group circuit
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => {
                const ids = selected[workout.id] ?? [];
                if (!ids.length) return;
                void api(`/api/workouts/${workout.id}/ungroup`, {
                  method: "POST",
                  body: JSON.stringify({ ids }),
                }).then(() => {
                  setSelected((current) => ({ ...current, [workout.id]: [] }));
                  return load();
                });
              }}
            >
              Ungroup
            </button>
          </div>

          {groupedRuns(workout.exercises).map((run, runIndex) => (
            <div key={`${workout.id}-${runIndex}`} className={run.tag ? "rounded-2xl border-l-4 border-[#c97b7b] bg-[#fbf7f4] p-2" : ""}>
              {run.tag ? <p className="mb-2 px-1 text-xs font-bold uppercase tracking-[0.14em] text-[#9b2c2c]">{groupLabel(run.tag)}</p> : null}
              <div className="space-y-2">
                {run.items.map((move) => (
                  <div key={move.id} className="rounded-2xl bg-cream p-3">
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex min-h-11 items-center gap-2 font-bold">
                        <input
                          type="checkbox"
                          checked={(selected[workout.id] ?? []).includes(move.id)}
                          onChange={() => toggle(workout.id, move.id)}
                        />
                        {move.exercise_name}
                      </label>
                      <button className="tap px-2 text-sm font-bold" onClick={() => void api(`/api/workout-exercises/${move.id}`, { method: "DELETE" }).then(load)}>
                        Delete
                      </button>
                    </div>
                    {data.program.program_kind === "client" && data.assigned[0] ? (
                      <MoveNote
                        clientId={data.assigned[0].id}
                        exerciseId={move.exercise_id}
                        exerciseName={move.exercise_name}
                        note={moveNotes[moveNoteKey(move.exercise_id, move.exercise_name)] ?? ""}
                        onSaved={(note) =>
                          setMoveNotes((current) => ({
                            ...current,
                            [moveNoteKey(move.exercise_id, move.exercise_name)]: note,
                          }))
                        }
                      />
                    ) : null}
                    <MoveTargets move={move} onSave={saveMove} />
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              className="field"
              placeholder="Find exercise"
              value={libraryQuery}
              onChange={(e) => setLibraryQuery(e.target.value)}
            />
            <select className="field" value={exerciseId} onChange={(e) => setExerciseId(e.target.value)}>
              <option value="">Add from library</option>
              {library
                .filter((exercise) => exercise.name.toLowerCase().includes(libraryQuery.trim().toLowerCase()))
                .map((exercise) => (
                  <option key={exercise.id} value={exercise.id}>{exercise.name}</option>
                ))}
            </select>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (!exerciseId) return;
                void api(`/api/workouts/${workout.id}/exercises`, {
                  method: "POST",
                  body: JSON.stringify({ exercise_id: exerciseId, sets: 3, reps: "10", rest_seconds: 90 }),
                }).then(load);
              }}
            >
              Add exercise
            </button>
          </div>
          </> : null}
        </section>
      ))}

      {progression && (
        <div className="fixed inset-0 z-40 overflow-auto bg-black/40 p-4">
          <div className="card mx-auto max-w-5xl space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Progression spreadsheet</p>
                <h2 className="display text-3xl">{progression.workout.name}</h2>
              </div>
              <button className="btn btn-ghost" onClick={() => setProgression(null)}>Close</button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-[720px] w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="sticky left-0 bg-white p-2 text-left">Exercise</th>
                    {progression.weeks.map((weekNumber, index) => (
                      <th key={weekNumber} className="p-2 text-left">Week {index + 1}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {progression.rows.map((row) => (
                    <tr key={row.sort_order} className="border-t border-[#e7e0d6]">
                      <td className="sticky left-0 bg-white p-2 font-bold">
                        {row.exercise_name}
                        {row.group_tag ? <span className="mt-1 block text-xs font-bold text-[#9b2c2c]">{groupLabel(row.group_tag)}</span> : null}
                      </td>
                      {progression.weeks.map((weekNumber) => {
                        const cell = row.cells[String(weekNumber)];
                        if (!cell) return <td key={weekNumber} className="p-2 text-muted">—</td>;
                        return (
                          <td key={weekNumber} className="p-2">
                            <div className="grid gap-1">
                              <input
                                className="field"
                                type="number"
                                defaultValue={cell.sets}
                                aria-label={`${row.exercise_name} week ${weekNumber} sets`}
                                onBlur={(e) => void saveProgressionCell(cell.id, { sets: Number(e.target.value) })}
                              />
                              <input
                                className="field"
                                defaultValue={cell.reps}
                                aria-label={`${row.exercise_name} week ${weekNumber} target`}
                                onBlur={(e) => void saveProgressionCell(cell.id, { reps: e.target.value })}
                              />
                              <input
                                className="field"
                                type="number"
                                defaultValue={cell.rest_seconds}
                                aria-label={`${row.exercise_name} week ${weekNumber} rest`}
                                onBlur={(e) => void saveProgressionCell(cell.id, { rest_seconds: Number(e.target.value) })}
                              />
                              <p className="text-[11px] text-muted">Sets · target · rest</p>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  async function saveProgressionCell(id: string, patch: Record<string, unknown>) {
    await api(`/api/workout-exercises/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
    if (progression) {
      setProgression(await api<Progression>(`/api/workouts/${progression.workout.id}/progression`));
    }
    await load();
  }
}
