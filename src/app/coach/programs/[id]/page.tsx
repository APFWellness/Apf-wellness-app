"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { groupLabel, groupedRuns } from "@/lib/supersets";

type Exercise = { id: string; name: string };
type Move = {
  id: string;
  exercise_name: string;
  sets: number;
  reps: string;
  target_load: string;
  target_rpe: string;
  rest_seconds: number;
  rest_label?: string;
  sets_label?: string;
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

export default function ProgramBuilderPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<ProgramPayload | null>(null);
  const [phaseId, setPhaseId] = useState("");
  const [week, setWeek] = useState(1);
  const [library, setLibrary] = useState<Exercise[]>([]);
  const [clients, setClients] = useState<{ id: string; name: string }[]>([]);
  const [clientId, setClientId] = useState("");
  const [exerciseId, setExerciseId] = useState("");
  const [libraryQuery, setLibraryQuery] = useState("");
  const [workoutName, setWorkoutName] = useState("");
  const [phaseName, setPhaseName] = useState("");
  const [phaseWeeks, setPhaseWeeks] = useState(4);
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [progression, setProgression] = useState<Progression | null>(null);
  const opened = useRef(false);

  async function load() {
    const payload = await api<ProgramPayload>(`/api/programs/${params.id}`);
    setData(payload);
    const current = payload.program.current_phase_id || payload.phases[0]?.id || "";
    setPhaseId((value) => value || current);
    if (!opened.current) {
      opened.current = true;
      const assignedWeek = payload.assigned[0]?.current_week;
      if (assignedWeek) setWeek(assignedWeek);
    }
    setLibrary(await api<Exercise[]>("/api/exercises"));
    const roster = await api<{ id: string; name: string }[]>("/api/clients");
    setClients(roster);
    setClientId((value) => value || roster[0]?.id || "");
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
          className="grid gap-2 sm:grid-cols-[1fr_120px_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            void api(`/api/programs/${params.id}/phases`, {
              method: "POST",
              body: JSON.stringify({ name: phaseName || undefined, duration_weeks: phaseWeeks }),
            }).then(() => {
              setPhaseName("");
              setPhaseId("");
              return load();
            });
          }}
        >
          <input className="field" placeholder="New phase name" value={phaseName} onChange={(e) => setPhaseName(e.target.value)} />
          <input className="field" type="number" min={1} max={12} value={phaseWeeks} onChange={(e) => setPhaseWeeks(Number(e.target.value))} aria-label="Phase duration in weeks" />
          <button className="btn btn-blush" type="submit">+ Add Phase</button>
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
            <div>
              <h2 className="display text-2xl">{workout.name}</h2>
              <p className="text-sm text-muted">{workout.weekday ? WEEKDAYS[workout.weekday - 1] : "Unscheduled"} · {workout.focus}</p>
            </div>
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
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <input className="field" type="number" defaultValue={move.sets} aria-label="Sets" onBlur={(e) => void saveMove({ ...move, sets: Number(e.target.value) })} />
                      <input className="field" defaultValue={move.reps} aria-label="Reps or time" onBlur={(e) => void saveMove({ ...move, reps: e.target.value })} />
                      <input className="field" type="number" defaultValue={move.rest_seconds} aria-label="Rest seconds" onBlur={(e) => void saveMove({ ...move, rest_seconds: Number(e.target.value) })} />
                      <p className="self-center text-xs text-muted">
                        {move.sets_label ? `${move.sets_label} · ` : ""}
                        {move.reps}
                        {move.rest_label ? ` · ${move.rest_label}` : move.rest_seconds ? ` · ${move.rest_seconds}s rest` : " · rest not listed"}
                      </p>
                    </div>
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
