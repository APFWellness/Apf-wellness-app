"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { MacroWeekEditor, type MacroDayTarget } from "@/components/macro-week-editor";

type MacroRequest = {
  id: string;
  request_type: "permission" | "targets";
  requested_note: string;
  requested_targets_json: { days?: MacroDayTarget[] } | null;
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
  const [days, setDays] = useState<MacroDayTarget[]>([]);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");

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
        <h2 className="display text-2xl">{canEdit ? "Edit My Macros" : "Request to take control of my macros"}</h2>
        {pending && <span className="chip bg-[#f8ecd9] text-[#9a5b12]">Pending trainer approval</span>}
      </div>
      {!canEdit && !pending && (
        <p className="text-sm text-muted">Your trainer sets these targets. You can request to take control of your macros.</p>
      )}
      <button className="btn btn-ghost w-full" type="button" onClick={() => setOpen((value) => !value)}>
        {open ? "Hide macros" : canEdit ? "Edit My Macros" : "Request to take control of my macros"}
      </button>
      {open && (
        <div className="space-y-3">
          {canEdit ? (
            <MacroWeekEditor clientId={clientId} saveLabel="Save my macros" onSaved={onSaved} />
          ) : (
            <>
              <MacroWeekEditor clientId={clientId} saveLabel="Save my macros" canSave={false} onSaved={onSaved} onDaysChange={setDays} />
              <textarea className="field min-h-20" placeholder="Note for your trainer" value={note} onChange={(e) => setNote(e.target.value)} />
              <button className="btn btn-primary w-full" type="button" disabled={Boolean(pending)} onClick={() => void requestChange("targets")}>
                Send proposed macros
              </button>
              <button className="btn btn-ghost w-full" type="button" disabled={Boolean(pending)} onClick={() => void requestChange("permission")}>
                Request to take control of my macros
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
