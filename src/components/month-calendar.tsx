"use client";

import { useEffect, useMemo, useState } from "react";
import { CARDIO_ACTIVITIES } from "@/lib/cardio";
import { api } from "@/lib/api";
import { addDays, formatStudioDate, startOfWeek, studioToday } from "@/lib/dates";
import { repeatLabel } from "@/lib/habits";
import { checkInRepeatLabel, type CheckInSeries } from "@/lib/check-ins";
import { CheckInSeriesDialog } from "@/components/check-in-series-dialog";
import { CheckInFormModal, type CheckInSubmission } from "@/components/check-in-form";
import { CheckInDeleteDialog } from "@/components/check-in-delete-dialog";
import type { CheckInTask } from "@/components/check-in-task";
import {
  WorkoutCalendarLegend,
  WorkoutStatusBadge,
  workoutCalendarClass,
  workoutCalendarTone,
} from "@/components/workout-calendar-status";

type WorkoutItem = { id: string; name: string; status?: string; moved_from?: string; source?: string };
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
};
type HabitItem = {
  id: string;
  name: string;
  notes?: string;
  target?: string;
  completed: boolean;
};
type ScheduleDay = {
  date: string;
  weekday: number;
  workouts: WorkoutItem[];
  cardio: CardioItem[];
  habits: HabitItem[];
  check_ins?: CheckInTask[];
};
type HabitRow = {
  id: string;
  name: string;
  notes?: string;
  target?: string;
  starts_on?: string | null;
  ends_on?: string | null;
  repeat_mode?: string | null;
  weekdays?: number[] | null;
  interval_days?: number | null;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const REPEAT_MODES = [
  ["once", "Does not repeat"],
  ["daily", "Daily"],
  ["weekdays", "Specific days of the week"],
  ["interval", "Every N days"],
] as const;

function monthStart(iso: string) {
  return `${iso.slice(0, 7)}-01`;
}

function shiftMonth(iso: string, delta: number) {
  const date = new Date(`${monthStart(iso)}T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 10);
}

function monthLabel(iso: string) {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${monthStart(iso)}T12:00:00Z`),
  );
}

export function MonthCalendar({ clientId }: { clientId: string }) {
  const today = studioToday();
  const [month, setMonth] = useState(monthStart(today));
  const [days, setDays] = useState<ScheduleDay[]>([]);
  const [phaseEnd, setPhaseEnd] = useState("");
  const [habits, setHabits] = useState<HabitRow[]>([]);
  const [error, setError] = useState("");
  const [cardioOpen, setCardioOpen] = useState<string | null>(null);
  const [habitOpen, setHabitOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [editingSeries, setEditingSeries] = useState<CheckInSeries | null>(null);
  const [seriesList, setSeriesList] = useState<CheckInSeries[]>([]);
  const [selectedCheckIn, setSelectedCheckIn] = useState<CheckInTask | null>(null);
  const [deletingCheckIn, setDeletingCheckIn] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [viewSubmission, setViewSubmission] = useState<CheckInSubmission | null>(null);
  const [instanceDate, setInstanceDate] = useState("");
  const [selected, setSelected] = useState<
    | { kind: "workout"; date: string; item: WorkoutItem }
    | { kind: "cardio"; date: string; item: CardioItem }
    | null
  >(null);
  const [moveDate, setMoveDate] = useState("");

  const gridStart = startOfWeek(month);
  const byDate = useMemo(() => new Map(days.map((day) => [day.date, day])), [days]);

  async function load(nextMonth = month) {
    const start = startOfWeek(nextMonth);
    const payload = await api<{ days: ScheduleDay[]; phase_ends_on?: string | null }>(
      `/api/schedule?clientId=${clientId}&start=${start}&days=42`,
    );
    setDays(payload.days);
    setPhaseEnd(payload.phase_ends_on || "");
    setHabits(await api<HabitRow[]>(`/api/habits?clientId=${clientId}`));
    setSeriesList(await api<CheckInSeries[]>(`/api/check-ins?clientId=${clientId}`));
  }

  useEffect(() => {
    void load(month).catch((err: Error) => setError(err.message));
  }, [clientId, month]);

  async function moveSelected() {
    if (!selected || !moveDate) return;
    setError("");
    try {
      if (selected.kind === "workout") {
        await api("/api/schedule/move", {
          method: "POST",
          body: JSON.stringify({
            client_id: clientId,
            workout_id: selected.item.id,
            from_date: selected.date,
            to_date: moveDate,
          }),
        });
      } else {
        await api(`/api/cardio/${selected.item.id}`, {
          method: "PATCH",
          body: JSON.stringify({ scheduled_on: moveDate }),
        });
      }
      setSelected(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not move that item");
    }
  }

  async function deleteSelectedCheckIn(scope: "one" | "future") {
    if (!selectedCheckIn) return;
    setDeleteBusy(true);
    setDeleteError("");
    try {
      await api(`/api/check-ins/${selectedCheckIn.series_id}/instance`, {
        method: "POST",
        body: JSON.stringify({ action: "delete", original_on: selectedCheckIn.original_on, scope }),
      });
      setDeletingCheckIn(false);
      setSelectedCheckIn(null);
      await load();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Could not delete that check-in");
    } finally {
      setDeleteBusy(false);
    }
  }

  async function removeSelected() {
    if (!selected) return;
    setError("");
    try {
      await api("/api/schedule/remove", {
        method: "POST",
        body: JSON.stringify({
          client_id: clientId,
          kind: selected.kind,
          id: selected.item.id,
          workout_id: selected.kind === "workout" ? selected.item.id : undefined,
          date: selected.date,
        }),
      });
      setSelected(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove that item");
    }
  }

  return (
    <div className="space-y-4">
      <section className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Calendar</p>
            <h2 className="display text-2xl">{monthLabel(month)}</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-ghost" type="button" onClick={() => setMonth(shiftMonth(month, -1))}>Prev Month</button>
            <button className="btn btn-ghost" type="button" onClick={() => setMonth(monthStart(today))}>Today</button>
            <button className="btn btn-ghost" type="button" onClick={() => setMonth(shiftMonth(month, 1))}>Next Month</button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" type="button" onClick={() => setCardioOpen(today)}>Add Cardio</button>
          <button className="btn btn-blush" type="button" onClick={() => setHabitOpen(true)}>Add Habit</button>
          <button className="btn btn-ghost" type="button" onClick={() => { setEditingSeries(null); setCheckInOpen(true); }}>Add Check-In</button>
        </div>
        <WorkoutCalendarLegend />
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold uppercase tracking-[0.12em] text-muted">
          {WEEKDAYS.map((label) => (
            <p key={label}>{label}</p>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 42 }, (_, index) => {
            const date = addDays(gridStart, index);
            const inMonth = date.slice(0, 7) === month.slice(0, 7);
            const day = byDate.get(date);
            return (
              <div
                key={date}
                className={`min-h-28 rounded-2xl p-2 ${inMonth ? "bg-cream" : "bg-white"} ${date === today ? "ring-2 ring-blush" : ""}`}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const kind = event.dataTransfer.getData("text/kind");
                  const id = event.dataTransfer.getData("text/id");
                  const from = event.dataTransfer.getData("text/from-date");
                  if (!kind || !id || !from || from === date) return;
                  if (kind === "workout") {
                    void api("/api/schedule/move", {
                      method: "POST",
                      body: JSON.stringify({ client_id: clientId, workout_id: id, from_date: from, to_date: date }),
                    }).then(() => load()).catch((err: Error) => setError(err.message));
                  } else if (kind === "cardio") {
                    void api(`/api/cardio/${id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ scheduled_on: date }),
                    }).then(() => load()).catch((err: Error) => setError(err.message));
                  }
                }}
              >
                <div className="flex items-center justify-between">
                  <p className={`text-xs font-bold ${inMonth ? "" : "text-muted"}`}>{Number(date.slice(8))}</p>
                  <button className="text-xs font-bold" type="button" aria-label={`Add on ${date}`} onClick={() => setCardioOpen(date)}>+</button>
                </div>
                <div className="mt-1 space-y-1">
                  {(day?.workouts ?? []).map((workout) => {
                    const tone = workoutCalendarTone(workout.status, date, today);
                    return (
                    <button
                      key={`${date}-${workout.id}`}
                      className={`block w-full rounded-xl border px-2 py-1 text-left text-[11px] font-bold ${workoutCalendarClass(tone)}`}
                      type="button"
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/kind", "workout");
                        event.dataTransfer.setData("text/id", workout.id);
                        event.dataTransfer.setData("text/from-date", date);
                      }}
                      onClick={() => {
                        setSelected({ kind: "workout", date, item: workout });
                        setMoveDate(date);
                      }}
                    >
                      <span className="flex items-center gap-1">
                        {tone === "completed" ? (
                          <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
                            <path d="M2.2 6.2 4.7 8.6 9.8 3.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        ) : null}
                        {workout.name}
                      </span>
                      {workout.source === "client" ? <span className="mt-0.5 block text-[10px] font-bold">Client workout · Strength</span> : null}
                      <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.08em]">
                        {tone === "completed" ? "Completed" : tone === "missed" ? "Not done" : workout.status === "in_progress" ? "In progress" : "Scheduled"}
                      </span>
                    </button>
                    );
                  })}
                  {(day?.cardio ?? []).map((item) => (
                    <button
                      key={item.id}
                      className={`block w-full rounded-xl border px-2 py-1 text-left text-[11px] font-bold ${item.source === "client" ? workoutCalendarClass(workoutCalendarTone(item.completed ? "completed" : "", date, today)) : "bg-[#e7f1ea]"}`}
                      type="button"
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/kind", "cardio");
                        event.dataTransfer.setData("text/id", item.id);
                        event.dataTransfer.setData("text/from-date", date);
                      }}
                      onClick={() => {
                        setSelected({ kind: "cardio", date, item });
                        setMoveDate(date);
                      }}
                    >
                      {item.activity} · {Math.round(item.duration_min)} min
                      {item.source === "client" ? " · Client workout · Cardio" : ""}
                      {item.completed ? " · Done" : ""}
                    </button>
                  ))}
                  {(day?.habits ?? []).map((habit) => (
                    <p key={`${date}-${habit.id}`} className="rounded-xl bg-[#f8ecd9] px-2 py-1 text-[11px] font-bold">
                      {habit.name}{habit.completed ? " · Done" : ""}
                    </p>
                  ))}
                  {(day?.check_ins ?? []).map((item) => (
                    <button
                      key={`${date}-${item.series_id}`}
                      className="block w-full rounded-xl bg-[#f4e4f0] px-2 py-1 text-left text-[11px] font-bold"
                      type="button"
                      onClick={() => {
                        setSelectedCheckIn(item);
                        setInstanceDate(item.scheduled_on);
                      }}
                    >
                      {item.title}{item.completed ? " · Done" : ""}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
      </section>

      {selected && (
        <section className="card space-y-3 p-4">
          <h3 className="display text-2xl">{selected.kind === "workout" ? selected.item.name : selected.item.activity}</h3>
          <p className="text-sm text-muted">{formatStudioDate(selected.date, "long")}</p>
          {selected.kind === "workout" ? (
            <WorkoutStatusBadge tone={workoutCalendarTone(selected.item.status, selected.date, today)} />
          ) : null}
          <label className="grid gap-1 text-sm font-bold">
            Move to
            <input className="field" type="date" value={moveDate} onChange={(e) => setMoveDate(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" type="button" onClick={() => void moveSelected()}>Save new date</button>
            <button className="btn btn-ghost" type="button" onClick={() => void removeSelected()}>Remove</button>
            <button className="btn btn-ghost" type="button" onClick={() => setSelected(null)}>Cancel</button>
          </div>
        </section>
      )}

      {cardioOpen && (
        <CardioDialog
          clientId={clientId}
          date={cardioOpen}
          phaseEnd={phaseEnd}
          onClose={() => setCardioOpen(null)}
          onSaved={() => {
            setCardioOpen(null);
            void load();
          }}
        />
      )}

      {selectedCheckIn && (
        <section className="card space-y-3 p-4">
          <h3 className="display text-2xl">{selectedCheckIn.title}</h3>
          <p className="text-sm">{selectedCheckIn.instructions}</p>
          <p className="text-sm text-muted">
            {selectedCheckIn.completed ? "Form submitted" : "Form not submitted"} · Measurements {selectedCheckIn.weight_logged || selectedCheckIn.measurements_logged ? "logged" : "not yet"}
          </p>
          {selectedCheckIn.submission_id && (
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => {
                void api<CheckInSubmission[]>(`/api/check-in-submissions?clientId=${clientId}`).then((rows) => {
                  setViewSubmission(rows.find((row) => row.id === selectedCheckIn.submission_id) ?? null);
                });
              }}
            >
              View submitted check-in
            </button>
          )}
          <label className="grid gap-1 text-sm font-bold">
            Move this check-in
            <input className="field" type="date" value={instanceDate} onChange={(e) => setInstanceDate(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => {
                void api(`/api/check-ins/${selectedCheckIn.series_id}/instance`, {
                  method: "POST",
                  body: JSON.stringify({ action: "move", original_on: selectedCheckIn.original_on, scheduled_on: instanceDate }),
                }).then(() => {
                  setSelectedCheckIn(null);
                  return load();
                });
              }}
            >
              Save this date
            </button>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                const series = seriesList.find((row) => row.id === selectedCheckIn.series_id) ?? null;
                setEditingSeries(series);
                setCheckInOpen(true);
              }}
            >
              Edit series
            </button>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                setDeleteError("");
                setDeletingCheckIn(true);
              }}
            >
              Delete
            </button>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                void api(`/api/check-ins/${selectedCheckIn.series_id}`, { method: "DELETE" }).then(() => {
                  setSelectedCheckIn(null);
                  return load();
                });
              }}
            >
              Delete series
            </button>
            <button className="btn btn-ghost" type="button" onClick={() => setSelectedCheckIn(null)}>Cancel</button>
          </div>
        </section>
      )}

      {deletingCheckIn && selectedCheckIn ? (
        <CheckInDeleteDialog
          target={{
            series_id: selectedCheckIn.series_id,
            original_on: selectedCheckIn.original_on,
            scheduled_on: selectedCheckIn.scheduled_on,
            title: selectedCheckIn.title,
            repeat_mode: selectedCheckIn.repeat_mode,
            future_count: selectedCheckIn.future_count,
          }}
          busy={deleteBusy}
          error={deleteError}
          onCancel={() => setDeletingCheckIn(false)}
          onDeleteOne={() => void deleteSelectedCheckIn("one")}
          onDeleteFuture={() => void deleteSelectedCheckIn("future")}
        />
      ) : null}

      {checkInOpen && (
        <CheckInSeriesDialog
          clientId={clientId}
          series={editingSeries}
          onClose={() => setCheckInOpen(false)}
          onSaved={() => {
            setCheckInOpen(false);
            setEditingSeries(null);
            void load();
          }}
        />
      )}

      {viewSubmission && (
        <CheckInFormModal
          clientId={clientId}
          submission={viewSubmission}
          scheduledOn={viewSubmission.scheduled_on}
          readOnly
          onClose={() => setViewSubmission(null)}
        />
      )}

      {habitOpen && (
        <HabitDialog
          clientId={clientId}
          onClose={() => setHabitOpen(false)}
          onSaved={() => {
            setHabitOpen(false);
            void load();
          }}
        />
      )}

      <section className="card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="display text-2xl">Check-Ins</h2>
          <button className="btn btn-ghost" type="button" onClick={() => { setEditingSeries(null); setCheckInOpen(true); }}>Add Check-In</button>
        </div>
        {seriesList.length === 0 && <p className="text-sm text-muted">No accountability check-ins scheduled yet.</p>}
        {seriesList.map((series) => (
          <button
            key={series.id}
            className="block w-full rounded-2xl bg-cream px-3 py-2 text-left"
            type="button"
            onClick={() => {
              setEditingSeries(series);
              setCheckInOpen(true);
            }}
          >
            <p className="font-bold">{series.title}</p>
            <p className="text-sm text-muted">
              {checkInRepeatLabel(series)} · starts {series.starts_on}
              {series.ends_on ? ` · ends ${series.ends_on}` : ""}
              {series.occurrence_count ? ` · ${series.occurrence_count} times` : ""}
            </p>
          </button>
        ))}
      </section>

      <section className="card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="display text-2xl">Habits</h2>
          <button className="btn btn-ghost" type="button" onClick={() => setHabitOpen(true)}>Add Habit</button>
        </div>
        {habits.length === 0 && <p className="text-sm text-muted">No habits scheduled yet.</p>}
        {habits.map((habit) => (
          <div key={habit.id} className="rounded-2xl bg-cream px-3 py-2">
            <p className="font-bold">{habit.name}</p>
            <p className="text-sm text-muted">
              {repeatLabel(habit)}
              {habit.starts_on ? ` · starts ${habit.starts_on}` : ""}
              {habit.ends_on ? ` · ends ${habit.ends_on}` : " · ongoing"}
            </p>
            {(habit.target || habit.notes) && (
              <p className="text-sm">{[habit.target, habit.notes].filter(Boolean).join(" · ")}</p>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}

function CardioDialog({
  clientId,
  date,
  phaseEnd,
  onClose,
  onSaved,
}: {
  clientId: string;
  date: string;
  phaseEnd: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [activity, setActivity] = useState<(typeof CARDIO_ACTIVITIES)[number]>("Walking");
  const [customName, setCustomName] = useState("");
  const [duration, setDuration] = useState("30");
  const [distance, setDistance] = useState("");
  const [notes, setNotes] = useState("");
  const [start, setStart] = useState(date);
  const [repeat, setRepeat] = useState(false);
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [end, setEnd] = useState(phaseEnd || date);
  const [error, setError] = useState("");

  async function save() {
    setError("");
    try {
      await api("/api/cardio", {
        method: "POST",
        body: JSON.stringify({
          client_id: clientId,
          activity,
          custom_name: customName,
          duration_min: Number(duration),
          distance_mi: distance,
          notes,
          scheduled_on: start,
          weekdays: repeat ? weekdays : [],
          end_on: repeat ? end : start,
        }),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add cardio");
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div className="card max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto p-4">
        <h2 className="display text-2xl">Add Cardio</h2>
        <label className="grid gap-1 text-sm font-bold">
          Activity
          <select className="field" value={activity} onChange={(e) => setActivity(e.target.value as (typeof CARDIO_ACTIVITIES)[number])}>
            {CARDIO_ACTIVITIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        {activity === "Custom" && (
          <input className="field" placeholder="Custom activity" value={customName} onChange={(e) => setCustomName(e.target.value)} />
        )}
        <label className="grid gap-1 text-sm font-bold">
          Duration (min)
          <input className="field" type="number" min={1} value={duration} onChange={(e) => setDuration(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Distance (mi)
          <input className="field" type="number" min={0} step="0.1" value={distance} onChange={(e) => setDistance(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Notes
          <input className="field" placeholder="Zone 2 / HR target" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Date
          <input className="field" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label className="flex items-center gap-2 text-sm font-bold">
          <input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} />
          Repeat on selected days of the week
        </label>
        {repeat && (
          <>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((label, index) => {
                const day = index + 1;
                const on = weekdays.includes(day);
                return (
                  <button
                    key={label}
                    className={`btn ${on ? "btn-primary" : "btn-ghost"}`}
                    type="button"
                    onClick={() => setWeekdays((current) => (on ? current.filter((item) => item !== day) : [...current, day]))}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <label className="grid gap-1 text-sm font-bold">
              End date
              <input className="field" type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
            </label>
          </>
        )}
        {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
        <button className="btn btn-primary w-full" type="button" onClick={() => void save()}>Save cardio</button>
        <button className="btn btn-ghost w-full" type="button" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

function HabitDialog({
  clientId,
  onClose,
  onSaved,
}: {
  clientId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const today = studioToday();
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [notes, setNotes] = useState("");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState("");
  const [mode, setMode] = useState<(typeof REPEAT_MODES)[number][0]>("daily");
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [intervalDays, setIntervalDays] = useState("2");
  const [error, setError] = useState("");

  async function save() {
    setError("");
    try {
      await api("/api/habits", {
        method: "POST",
        body: JSON.stringify({
          client_id: clientId,
          name,
          target,
          notes,
          starts_on: start,
          ends_on: end,
          repeat_mode: mode,
          weekdays,
          interval_days: Number(intervalDays),
        }),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add that habit");
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div className="card max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto p-4">
        <h2 className="display text-2xl">Add Habit</h2>
        <input className="field" placeholder="Habit name" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="field" placeholder="Target (optional)" value={target} onChange={(e) => setTarget(e.target.value)} />
        <input className="field" placeholder="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <label className="grid gap-1 text-sm font-bold">
          Start date
          <input className="field" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <div className="grid gap-2">
          {REPEAT_MODES.map(([value, label]) => (
            <button key={value} className={`btn ${mode === value ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setMode(value)}>
              {label}
            </button>
          ))}
        </div>
        {mode === "weekdays" && (
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((label, index) => {
              const day = index + 1;
              const on = weekdays.includes(day);
              return (
                <button
                  key={label}
                  className={`btn ${on ? "btn-primary" : "btn-ghost"}`}
                  type="button"
                  onClick={() => setWeekdays((current) => (on ? current.filter((item) => item !== day) : [...current, day]))}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
        {mode === "interval" && (
          <label className="grid gap-1 text-sm font-bold">
            Every N days
            <input className="field" type="number" min={1} value={intervalDays} onChange={(e) => setIntervalDays(e.target.value)} />
          </label>
        )}
        <label className="grid gap-1 text-sm font-bold">
          End date (optional)
          <input className="field" type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
        {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
        <button className="btn btn-primary w-full" type="button" onClick={() => void save()}>Save habit</button>
        <button className="btn btn-ghost w-full" type="button" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
