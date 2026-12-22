"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { addDays, formatStudioDate, startOfWeek, studioToday } from "@/lib/dates";

type ScheduledWorkout = { id: string; name: string; moved_from?: string };
type ScheduleDay = { date: string; weekday: number; workouts: ScheduledWorkout[] };

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function WeekSchedule({ clientId }: { clientId: string }) {
  const [start, setStart] = useState(startOfWeek(studioToday()));
  const [days, setDays] = useState<ScheduleDay[]>([]);
  const [moving, setMoving] = useState<{ workout: ScheduledWorkout; from: string } | null>(null);
  const [target, setTarget] = useState("");
  const [error, setError] = useState("");

  async function load(weekStart = start) {
    const payload = await api<{ days: ScheduleDay[] }>(`/api/schedule?clientId=${clientId}&start=${weekStart}`);
    setDays(payload.days);
  }

  useEffect(() => {
    void load(start).catch((err: Error) => setError(err.message));
  }, [clientId, start]);

  async function move(workoutId: string, from: string, to: string) {
    setError("");
    try {
      await api("/api/schedule/move", {
        method: "POST",
        body: JSON.stringify({ client_id: clientId, workout_id: workoutId, from_date: from, to_date: to }),
      });
      setMoving(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not move that workout");
    }
  }

  return (
    <section className="card space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="display text-2xl">Schedule</h2>
        <div className="flex gap-2">
          <button className="btn btn-ghost" type="button" onClick={() => setStart(addDays(start, -7))}>Previous week</button>
          <button className="btn btn-ghost" type="button" onClick={() => setStart(startOfWeek(studioToday()))}>This week</button>
          <button className="btn btn-ghost" type="button" onClick={() => setStart(addDays(start, 7))}>Next week</button>
        </div>
      </div>
      <div className="grid gap-2 md:grid-cols-7">
        {days.map((day, index) => (
          <div
            key={day.date}
            className="min-h-28 rounded-2xl bg-cream p-3"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const workoutId = event.dataTransfer.getData("text/workout-id");
              const from = event.dataTransfer.getData("text/from-date");
              if (workoutId && from) void move(workoutId, from, day.date);
            }}
          >
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">{WEEKDAYS[index]}</p>
            <p className="text-xs text-muted">{formatStudioDate(day.date)}</p>
            <div className="mt-2 space-y-2">
              {day.workouts.map((workout) => (
                <div
                  key={`${day.date}-${workout.id}`}
                  className="rounded-xl bg-white p-2"
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData("text/workout-id", workout.id);
                    event.dataTransfer.setData("text/from-date", day.date);
                  }}
                >
                  <p className="text-sm font-bold">{workout.name}</p>
                  <button
                    className="mt-1 text-xs font-bold text-muted"
                    type="button"
                    onClick={() => {
                      setMoving({ workout, from: day.date });
                      setTarget(day.date);
                    }}
                  >
                    Move / Reschedule
                  </button>
                </div>
              ))}
              {day.workouts.length === 0 && <p className="text-xs text-muted">Rest</p>}
            </div>
          </div>
        ))}
      </div>
      {moving && (
        <form
          className="grid gap-2 rounded-2xl bg-cream p-3"
          onSubmit={(event) => {
            event.preventDefault();
            void move(moving.workout.id, moving.from, target);
          }}
        >
          <p className="text-sm font-bold">Move {moving.workout.name}</p>
          <div className="flex flex-wrap gap-2">
            {days.map((day, index) => (
              <button key={day.date} className={`btn ${target === day.date ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setTarget(day.date)}>
                {WEEKDAYS[index]}
              </button>
            ))}
          </div>
          <input className="field" type="date" value={target} onChange={(e) => setTarget(e.target.value)} required />
          <div className="flex gap-2">
            <button className="btn btn-primary" type="submit">Save new date</button>
            <button className="btn btn-ghost" type="button" onClick={() => setMoving(null)}>Cancel</button>
          </div>
        </form>
      )}
      {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
    </section>
  );
}
