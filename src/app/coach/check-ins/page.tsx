"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CheckInSeriesDialog } from "@/components/check-in-series-dialog";
import { CheckInDeleteDialog, type CheckInDeleteTarget } from "@/components/check-in-delete-dialog";
import { api } from "@/lib/api";
import { addDays, formatStudioDate, startOfWeek, studioToday } from "@/lib/dates";

type CheckInItem = {
  series_id: string;
  client_id: string;
  client_name: string;
  title: string;
  scheduled_on: string;
  original_on: string;
  repeat_mode: string;
  future_count?: number;
  completed: boolean;
  trainer_done?: boolean;
  trainer_notes?: string;
};

type CalendarPayload = {
  today: string;
  clients: { id: string; name: string }[];
  days: { date: string; check_ins: CheckInItem[] }[];
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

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

export default function CoachCheckInCalendarPage() {
  const today = studioToday();
  const [month, setMonth] = useState(monthStart(today));
  const [data, setData] = useState<CalendarPayload | null>(null);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState(today);
  const [clientId, setClientId] = useState("");
  const [pickingClient, setPickingClient] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [deleting, setDeleting] = useState<CheckInDeleteTarget | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const gridStart = startOfWeek(month);
  const byDate = useMemo(() => new Map((data?.days ?? []).map((day) => [day.date, day.check_ins])), [data]);
  const selected = byDate.get(selectedDate) ?? [];
  const todayItems = byDate.get(today) ?? [];

  async function load(nextMonth = month) {
    const start = startOfWeek(nextMonth);
    const payload = await api<CalendarPayload>(`/api/check-in-calendar?start=${start}&days=42`);
    setData(payload);
    if (!clientId && payload.clients[0]) setClientId(payload.clients[0].id);
  }

  useEffect(() => {
    void load(month).catch((err: Error) => setError(err.message));
  }, [month]);

  async function deleteCheckIn(scope: "one" | "future") {
    if (!deleting) return;
    setDeleteBusy(true);
    setDeleteError("");
    try {
      await api(`/api/check-ins/${deleting.series_id}/instance`, {
        method: "POST",
        body: JSON.stringify({ action: "delete", original_on: deleting.original_on, scope }),
      });
      setDeleting(null);
      await load();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Could not delete that check-in");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Trainer calendar</p>
        <h1 className="display text-4xl">Check-ins</h1>
        <p className="mt-1 text-sm text-muted">
          See when to check in with each client. Scheduling here uses the same check-in that appears on that client&apos;s calendar.
        </p>
      </div>

      {todayItems.length > 0 ? (
        <section className="card space-y-2 border-[#c97b7b] p-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9b2c2c]">Today · {formatStudioDate(today, "long")}</p>
          <h2 className="display text-2xl">Check in with these clients today</h2>
          <ul className="space-y-1 text-sm">
            {todayItems.map((item) => (
              <li key={`${item.series_id}-${item.client_id}`}>
                <Link className="font-bold underline" href={`/coach/clients/${item.client_id}?tab=calendar`}>
                  {item.client_name}
                </Link>
                {" · "}
                {item.title}
                {item.completed ? " · Form submitted" : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="text-sm text-muted">No client check-ins are scheduled for today.</p>
      )}

      {error ? <p className="text-sm font-bold text-[#9b2c2c]">{error}</p> : null}

      <section className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="display text-2xl">{monthLabel(month)}</h2>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-ghost" type="button" onClick={() => setMonth(shiftMonth(month, -1))}>Prev Month</button>
            <button className="btn btn-ghost" type="button" onClick={() => { setMonth(monthStart(today)); setSelectedDate(today); }}>Today</button>
            <button className="btn btn-ghost" type="button" onClick={() => setMonth(shiftMonth(month, 1))}>Next Month</button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold uppercase tracking-[0.12em] text-muted">
          {WEEKDAYS.map((label) => (
            <p key={label}>{label}</p>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 42 }, (_, index) => {
            const date = addDays(gridStart, index);
            const inMonth = date.slice(0, 7) === month.slice(0, 7);
            const items = byDate.get(date) ?? [];
            return (
              <button
                key={date}
                type="button"
                className={`min-h-24 rounded-2xl p-2 text-left ${inMonth ? "bg-cream" : "bg-white"} ${date === today ? "ring-2 ring-blush" : ""} ${date === selectedDate ? "outline outline-2 outline-charcoal" : ""}`}
                onClick={() => setSelectedDate(date)}
              >
                <p className="text-xs font-bold">{Number(date.slice(8))}</p>
                <div className="mt-1 space-y-1">
                  {items.slice(0, 3).map((item) => (
                    <p key={`${item.series_id}-${item.scheduled_on}`} className="text-[10px] font-bold leading-tight">
                      {item.client_name}
                    </p>
                  ))}
                  {items.length > 3 ? <p className="text-[11px] text-muted">+{items.length - 3} more</p> : null}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Selected day</p>
            <h2 className="display text-2xl">{formatStudioDate(selectedDate, "long")}</h2>
          </div>
          <button className="btn btn-primary" type="button" onClick={() => setPickingClient(true)} disabled={!data?.clients.length}>
            Schedule check-in
          </button>
        </div>
        {selected.length === 0 ? <p className="text-sm text-muted">No check-ins scheduled for this day.</p> : null}
        <div className="space-y-2">
          {selected.map((item) => (
            <div key={`${item.series_id}-${item.scheduled_on}`} className="rounded-2xl bg-cream px-3 py-3">
              <Link href={`/coach/clients/${item.client_id}?tab=calendar`} className="block">
                <p className="font-bold">{item.client_name}</p>
                <p className="text-sm text-muted">
                  {item.title} · {formatStudioDate(item.scheduled_on)}
                  {item.repeat_mode === "once" ? " · One-time" : " · Repeating"}
                  {item.completed ? " · Form submitted" : ""}
                  {item.trainer_done ? " · Done" : ""}
                </p>
              </Link>
              <label className="mt-2 flex items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={Boolean(item.trainer_done)}
                  onChange={(event) => {
                    void api("/api/check-in-reviews", {
                      method: "POST",
                      body: JSON.stringify({
                        client_id: item.client_id,
                        series_id: item.series_id,
                        scheduled_on: item.scheduled_on,
                        done: event.target.checked,
                        notes: item.trainer_notes ?? "",
                      }),
                    }).then(() => load());
                  }}
                />
                Mark done
              </label>
              <textarea
                className="field mt-2 min-h-16"
                placeholder="Trainer notes"
                defaultValue={item.trainer_notes ?? ""}
                onBlur={(event) => {
                  void api("/api/check-in-reviews", {
                    method: "POST",
                    body: JSON.stringify({
                      client_id: item.client_id,
                      series_id: item.series_id,
                      scheduled_on: item.scheduled_on,
                      done: Boolean(item.trainer_done),
                      notes: event.target.value,
                    }),
                  });
                }}
              />
              <button
                className="btn btn-ghost mt-2"
                type="button"
                onClick={() => {
                  setDeleteError("");
                  setDeleting({
                    series_id: item.series_id,
                    original_on: item.original_on,
                    scheduled_on: item.scheduled_on,
                    title: item.title,
                    client_name: item.client_name,
                    repeat_mode: item.repeat_mode,
                    future_count: item.future_count,
                  });
                }}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </section>

      {pickingClient ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="card w-full max-w-md space-y-3 p-4">
            <h2 className="display text-2xl">Schedule a check-in</h2>
            <p className="text-sm text-muted">Choose the client, then set a one-time or repeating check-in for {formatStudioDate(selectedDate, "long")}.</p>
            <label className="grid gap-1 text-sm font-bold">
              Client
              <select className="field" value={clientId} onChange={(event) => setClientId(event.target.value)}>
                {(data?.clients ?? []).map((client) => (
                  <option key={client.id} value={client.id}>{client.name}</option>
                ))}
              </select>
            </label>
            <button
              className="btn btn-primary w-full"
              type="button"
              disabled={!clientId}
              onClick={() => {
                setPickingClient(false);
                setScheduling(true);
              }}
            >
              Continue
            </button>
            <button className="btn btn-ghost w-full" type="button" onClick={() => setPickingClient(false)}>Cancel</button>
          </div>
        </div>
      ) : null}

      {deleting ? (
        <CheckInDeleteDialog
          target={deleting}
          busy={deleteBusy}
          error={deleteError}
          onCancel={() => setDeleting(null)}
          onDeleteOne={() => void deleteCheckIn("one")}
          onDeleteFuture={() => void deleteCheckIn("future")}
        />
      ) : null}

      {scheduling && clientId ? (
        <CheckInSeriesDialog
          clientId={clientId}
          defaultDate={selectedDate}
          onClose={() => setScheduling(false)}
          onSaved={() => {
            setScheduling(false);
            void load().catch((err: Error) => setError(err.message));
          }}
        />
      ) : null}
    </div>
  );
}
