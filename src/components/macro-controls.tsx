"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type DayTarget = {
  weekday: number;
  day_type: string;
  calorie_target: number;
  protein_target: number;
  carb_target: number;
  fat_target: number;
  fiber_target?: number;
};

type MacroRequest = {
  id: string;
  request_type: "permission" | "targets";
  requested_note: string;
  requested_targets_json: { days?: DayTarget[] } | null;
  status: string;
};

export function ClientMacroPanel({
  clientId,
  canEdit,
  pending,
  onSaved,
}: {
  clientId: string;
  canEdit: boolean;
  pending: MacroRequest | null;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState<DayTarget[]>([]);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    void api<DayTarget[]>(`/api/day-targets?clientId=${clientId}`).then(setDays);
  }, [clientId]);

  function updateDay(weekday: number, patch: Partial<DayTarget>) {
    setDays((current) => current.map((row) => (row.weekday === weekday ? { ...row, ...patch } : row)));
  }

  async function save() {
    setMessage("");
    try {
      await api("/api/day-targets", { method: "POST", body: JSON.stringify({ client_id: clientId, days }) });
      setMessage("Macros saved.");
      onSaved();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save macros");
    }
  }

  async function requestChange(requestType: "permission" | "targets") {
    setMessage("");
    try {
      await api("/api/macro-requests", {
        method: "POST",
        body: JSON.stringify({
          request_type: requestType,
          requested_note: note,
          requested_targets_json: requestType === "targets" ? { days } : null,
        }),
      });
      setMessage("Request sent.");
      onSaved();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not send that request");
    }
  }

  return (
    <section className="card space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="display text-2xl">{canEdit ? "Edit My Macros" : "Request Macro Adjustment"}</h2>
        {pending && <span className="chip bg-[#f8ecd9] text-[#9a5b12]">Pending trainer approval</span>}
      </div>
      {!canEdit && !pending && (
        <p className="text-sm text-muted">Your trainer sets these targets. You can ask to adjust them.</p>
      )}
      <button className="btn btn-ghost w-full" type="button" onClick={() => setOpen((value) => !value)}>
        {open ? "Hide macros" : canEdit ? "Edit My Macros" : "Request Macro Adjustment"}
      </button>
      {open && (
        <div className="space-y-3">
          {days.map((row) => (
            <div key={row.weekday} className="rounded-2xl bg-cream p-3">
              <p className="mb-2 font-bold">{WEEKDAYS[row.weekday - 1]}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <input className="field" type="number" value={row.calorie_target} onChange={(e) => updateDay(row.weekday, { calorie_target: Number(e.target.value) })} aria-label="Calories" />
                <input className="field" type="number" value={row.protein_target} onChange={(e) => updateDay(row.weekday, { protein_target: Number(e.target.value) })} aria-label="Protein" />
                <input className="field" type="number" value={row.carb_target} onChange={(e) => updateDay(row.weekday, { carb_target: Number(e.target.value) })} aria-label="Carbs" />
                <input className="field" type="number" value={row.fat_target} onChange={(e) => updateDay(row.weekday, { fat_target: Number(e.target.value) })} aria-label="Fat" />
                <input className="field" type="number" value={row.fiber_target ?? 25} onChange={(e) => updateDay(row.weekday, { fiber_target: Number(e.target.value) })} aria-label="Fiber" />
              </div>
            </div>
          ))}
          {canEdit ? (
            <button className="btn btn-primary w-full" type="button" onClick={() => void save()}>Save my macros</button>
          ) : (
            <>
              <textarea className="field min-h-20" placeholder="Note for your trainer" value={note} onChange={(e) => setNote(e.target.value)} />
              <button className="btn btn-primary w-full" type="button" disabled={Boolean(pending)} onClick={() => void requestChange("targets")}>
                Send proposed macros
              </button>
              <button className="btn btn-ghost w-full" type="button" disabled={Boolean(pending)} onClick={() => void requestChange("permission")}>
                Ask to edit my own macros
              </button>
            </>
          )}
          {message && <p className="text-sm text-muted">{message}</p>}
        </div>
      )}
    </section>
  );
}

export function CoachMacroControls({ clientId, onSaved }: { clientId: string; onSaved: () => void }) {
  const [allowed, setAllowed] = useState(false);
  const [ready, setReady] = useState(false);
  const [requests, setRequests] = useState<MacroRequest[]>([]);
  const [varianceMode, setVarianceMode] = useState<"grams" | "percent">("grams");
  const [varianceValue, setVarianceValue] = useState("5");
  const [varianceMessage, setVarianceMessage] = useState("");

  async function load() {
    const detail = await api<{ client: { can_edit_own_macros?: boolean; macro_variance_mode?: string; macro_variance_value?: number } }>(`/api/clients/${clientId}`);
    setAllowed(Boolean(detail.client.can_edit_own_macros));
    setVarianceMode(detail.client.macro_variance_mode === "percent" ? "percent" : "grams");
    setVarianceValue(String(detail.client.macro_variance_value ?? 5));
    setRequests(await api<MacroRequest[]>(`/api/macro-requests?clientId=${clientId}`));
    setReady(true);
  }

  useEffect(() => {
    void load();
  }, [clientId]);

  async function toggle(next: boolean) {
    await api(`/api/clients/${clientId}`, { method: "PATCH", body: JSON.stringify({ can_edit_own_macros: next }) });
    setAllowed(next);
    onSaved();
  }

  async function resolve(id: string, action: "approve" | "decline") {
    await api(`/api/macro-requests/${id}/${action}`, {
      method: "POST",
      body: JSON.stringify({ allow_edit: action === "approve" }),
    });
    await load();
    onSaved();
  }

  const pending = requests.filter((row) => row.status === "pending");

  if (!ready) {
    return (
      <section className="card space-y-3 p-4">
        <p className="font-bold">Allow client to adjust own macros</p>
        <p className="text-sm text-muted">Loading macro permission…</p>
      </section>
    );
  }

  return (
    <section className="card space-y-3 p-4">
      <label className="flex items-center justify-between gap-3">
        <span className="font-bold">Allow client to adjust own macros</span>
        <input type="checkbox" checked={allowed} onChange={(e) => void toggle(e.target.checked)} />
      </label>
      <div className="grid gap-2 rounded-2xl bg-cream p-3">
        <p className="font-bold">Macro variance</p>
        <div className="flex flex-wrap gap-2">
          <button className={`btn ${varianceMode === "grams" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setVarianceMode("grams")}>By Grams</button>
          <button className={`btn ${varianceMode === "percent" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setVarianceMode("percent")}>By Percentage</button>
        </div>
        <label className="grid gap-1 text-sm font-bold">
          {varianceMode === "percent" ? "Allowed percent" : "Allowed grams"}
          <input className="field" type="number" min={0} step="0.5" value={varianceValue} onChange={(e) => setVarianceValue(e.target.value)} />
        </label>
        <button
          className="btn btn-primary"
          type="button"
          onClick={() => {
            setVarianceMessage("");
            void api(`/api/clients/${clientId}`, {
              method: "PATCH",
              body: JSON.stringify({
                macro_variance_mode: varianceMode,
                macro_variance_value: Number(varianceValue),
              }),
            })
              .then(() => setVarianceMessage("Macro variance saved."))
              .catch((err: Error) => setVarianceMessage(err.message));
          }}
        >
          Save variance
        </button>
        {varianceMessage && <p className="text-sm text-muted">{varianceMessage}</p>}
      </div>
      {pending.map((row) => (
        <div key={row.id} className="rounded-2xl bg-cream p-3">
          <p className="font-bold">{row.request_type === "permission" ? "Wants to edit macros" : "Proposed new macros"}</p>
          {row.requested_note && <p className="text-sm text-muted">{row.requested_note}</p>}
          <div className="mt-2 flex gap-2">
            <button className="btn btn-primary" type="button" onClick={() => void resolve(row.id, "approve")}>Approve</button>
            <button className="btn btn-ghost" type="button" onClick={() => void resolve(row.id, "decline")}>Decline</button>
          </div>
        </div>
      ))}
    </section>
  );
}
