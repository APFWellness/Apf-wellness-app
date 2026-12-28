"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { addDays, formatStudioDate, startOfWeek, studioToday } from "@/lib/dates";
import { CheckInFormModal } from "@/components/check-in-form";
import { CheckInTaskCard, type CheckInTask } from "@/components/check-in-task";
import { CheckInDeleteDialog } from "@/components/check-in-delete-dialog";
import {
  WorkoutCalendarLegend,
  WorkoutStatusBadge,
  workoutCalendarClass,
  workoutCalendarTone,
} from "@/components/workout-calendar-status";

type ScheduledWorkout = { id: string; name: string; moved_from?: string; status?: string; source?: string };
type CardioItem = {
  id: string;
  activity: string;
  duration_min: number;
  distance_mi: number | null;
  notes: string;
  completed: boolean;
  actual_duration_min: number | null;
  actual_distance_mi: number | null;
  source?: string;
  calories?: number | null;
};
type ScheduleDay = { date: string; weekday: number; workouts: ScheduledWorkout[]; cardio?: CardioItem[]; check_ins?: CheckInTask[] };

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function WeekSchedule({
  clientId,
  canLogCardio = false,
  canManageCheckIns = false,
  canManageOwnWorkouts = false,
  from = "/client",
  onSelectDate,
}: {
  clientId: string;
  canLogCardio?: boolean;
  canManageCheckIns?: boolean;
  canManageOwnWorkouts?: boolean;
  from?: string;
  onSelectDate?: (date: string) => void;
}) {
  const [start, setStart] = useState(startOfWeek(studioToday()));
  const [days, setDays] = useState<ScheduleDay[]>([]);
  const [moving, setMoving] = useState<{ workout: ScheduledWorkout; from: string } | null>(null);
  const [target, setTarget] = useState("");
  const [error, setError] = useState("");
  const [openCheckIn, setOpenCheckIn] = useState<CheckInTask | null>(null);
  const [deletingCheckIn, setDeletingCheckIn] = useState<CheckInTask | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  async function load(weekStart = start) {
    const payload = await api<{ days: ScheduleDay[] }>(`/api/schedule?clientId=${clientId}&start=${weekStart}`);
    setDays(payload.days);
  }

  useEffect(() => {
    void load(start).catch((err: Error) => setError(err.message));
  }, [clientId, start]);

  async function deleteCheckIn(scope: "one" | "future") {
    if (!deletingCheckIn) return;
    setDeleteBusy(true);
    setDeleteError("");
    try {
      await api(`/api/check-ins/${deletingCheckIn.series_id}/instance`, {
        method: "POST",
        body: JSON.stringify({ action: "delete", original_on: deletingCheckIn.original_on, scope }),
      });
      setDeletingCheckIn(null);
      setOpenCheckIn(null);
      await load();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Could not delete that check-in");
    } finally {
      setDeleteBusy(false);
    }
  }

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
      <WorkoutCalendarLegend />
      <div className="grid gap-2 md:grid-cols-7">
        {days.map((day, index) => (
          <div
            key={day.date}
            className="min-h-28 rounded-2xl bg-cream p-3"
            onClick={() => onSelectDate?.(day.date)}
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
              {day.workouts.map((workout) => {
                const tone = workoutCalendarTone(workout.status, day.date, studioToday());
                return (
                <div
                  key={`${day.date}-${workout.id}`}
                  className={`rounded-xl border p-2 ${workoutCalendarClass(tone)}`}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData("text/workout-id", workout.id);
                    event.dataTransfer.setData("text/from-date", day.date);
                  }}
                >
                  <Link
                    className="block text-sm font-bold"
                    href={
                      workout.status === "in_progress"
                        ? `/client/workout?workoutId=${workout.id}&start=1&clientId=${clientId}&from=${from}`
                        : `/client/workout?workoutId=${workout.id}&clientId=${clientId}&from=${from}`
                    }
                  >
                    {workout.name}
                    {workout.status === "completed" ? " · Edit" : ""}
                  </Link>
                  {workout.source === "client" ? <p className="text-[11px] font-bold text-muted">Client workout · Strength</p> : null}
                  {canManageOwnWorkouts && workout.source === "client" ? (
                    <button
                      className="mt-1 text-xs font-bold"
                      type="button"
                      onClick={() => {
                        void api(`/api/client-workouts/${workout.id}`, { method: "DELETE" }).then(() => load());
                      }}
                    >
                      Delete
                    </button>
                  ) : null}
                  <div className="mt-1">
                    <WorkoutStatusBadge tone={tone} />
                  </div>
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
                );
              })}
              {(day.cardio ?? []).map((item) => {
                const tone = item.source === "client" ? workoutCalendarTone(item.completed ? "completed" : "", day.date, studioToday()) : null;
                return (
                <div key={item.id} className={`rounded-xl border p-2 ${tone ? workoutCalendarClass(tone) : "bg-[#e7f1ea]"}`}>
                  <p className="text-sm font-bold">{item.activity}</p>
                  {item.source === "client" ? <p className="text-[11px] font-bold">Client workout · Cardio</p> : null}
                  <p className="text-xs text-muted">
                    {Math.round(item.duration_min)} min{item.distance_mi ? ` · ${item.distance_mi} mi` : ""}
                    {item.completed ? " · Done" : ""}
                  </p>
                  {tone ? <WorkoutStatusBadge tone={tone} /> : null}
                  {canManageOwnWorkouts && item.source === "client" ? (
                    <button
                      className="mt-1 text-xs font-bold"
                      type="button"
                      onClick={() => {
                        void api(`/api/cardio/${item.id}`, { method: "DELETE" }).then(() => load());
                      }}
                    >
                      Delete
                    </button>
                  ) : null}
                  {item.notes && <p className="text-xs text-muted">{item.notes}</p>}
                  {canLogCardio && (
                    <CardioLog
                      item={item}
                      onSaved={() => void load()}
                    />
                  )}
                </div>
                );
              })}
              {(day.check_ins ?? []).map((item) => (
                <div key={`${day.date}-${item.series_id}`} className="rounded-xl bg-[#f4e4f0] p-2">
                  <button className="block w-full text-left" type="button" onClick={() => setOpenCheckIn(item)}>
                    <p className="text-sm font-bold">{item.title}</p>
                    <p className="text-xs text-muted">{item.completed ? "Complete" : "Due"}</p>
                  </button>
                  {canManageCheckIns ? (
                    <button
                      className="mt-1 text-xs font-bold"
                      type="button"
                      onClick={() => {
                        setDeleteError("");
                        setDeletingCheckIn(item);
                      }}
                    >
                      Delete
                    </button>
                  ) : null}
                </div>
              ))}
              {day.workouts.length === 0 && (day.cardio ?? []).length === 0 && <p className="text-xs text-muted">Rest</p>}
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
      {deletingCheckIn ? (
        <CheckInDeleteDialog
          target={{
            series_id: deletingCheckIn.series_id,
            original_on: deletingCheckIn.original_on,
            scheduled_on: deletingCheckIn.scheduled_on,
            title: deletingCheckIn.title,
            repeat_mode: deletingCheckIn.repeat_mode,
            future_count: deletingCheckIn.future_count,
          }}
          busy={deleteBusy}
          error={deleteError}
          onCancel={() => setDeletingCheckIn(null)}
          onDeleteOne={() => void deleteCheckIn("one")}
          onDeleteFuture={() => void deleteCheckIn("future")}
        />
      ) : null}
      {openCheckIn && canLogCardio && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={() => setOpenCheckIn(null)}>
          <div className="w-full max-w-lg" onClick={(event) => event.stopPropagation()}>
            <CheckInTaskCard
              clientId={clientId}
              task={openCheckIn}
              onChanged={() => {
                void load();
              }}
            />
            <button className="btn btn-ghost mt-3 w-full" type="button" onClick={() => setOpenCheckIn(null)}>
              Close
            </button>
          </div>
        </div>
      )}
      {openCheckIn && !canLogCardio && (
        <CheckInFormModal
          clientId={clientId}
          seriesId={openCheckIn.series_id}
          scheduledOn={openCheckIn.scheduled_on}
          readOnly
          onClose={() => setOpenCheckIn(null)}
          onSaved={() => void load()}
        />
      )}
    </section>
  );
}

function CardioLog({ item, onSaved }: { item: CardioItem; onSaved: () => void }) {
  const [minutes, setMinutes] = useState(String(item.actual_duration_min ?? item.duration_min));
  const [distance, setDistance] = useState(item.actual_distance_mi == null ? (item.distance_mi == null ? "" : String(item.distance_mi)) : String(item.actual_distance_mi));

  return (
    <div className="mt-2 space-y-1">
      <input className="field" inputMode="decimal" value={minutes} onChange={(e) => setMinutes(e.target.value)} aria-label="Actual minutes" />
      <input className="field" inputMode="decimal" value={distance} onChange={(e) => setDistance(e.target.value)} aria-label="Actual miles" placeholder="Miles" />
      <button
        className="btn btn-primary w-full"
        type="button"
        onClick={() =>
          void api(`/api/cardio/${item.id}`, {
            method: "PATCH",
            body: JSON.stringify({
              actual_duration_min: Number(minutes),
              actual_distance_mi: distance === "" ? null : Number(distance),
              completed: !item.completed,
            }),
          }).then(onSaved)
        }
      >
        {item.completed ? "Mark not done" : "Done"}
      </button>
    </div>
  );
}
