"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type RosterClient = {
  id: string;
  name: string;
  coach_name: string;
  program_name: string | null;
  phase_name: string | null;
  membership: string;
  compliance: string;
  workouts_done: number;
  workouts_expected: number;
  food_days: number;
  habits_done: number;
  unread: number;
};

export default function CoachRosterPage() {
  const [roster, setRoster] = useState<RosterClient[]>([]);
  const [pendingMacros, setPendingMacros] = useState<{ id: string; client_id: string; client_name: string; request_type: string }[]>([]);
  const [coaches, setCoaches] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", coach_id: "", membership: "coaching" });

  async function load() {
    const data = await api<{
      roster: RosterClient[];
      coaches: { id: string; name: string }[];
      pending_macros?: { id: string; client_id: string; client_name: string; request_type: string }[];
    }>("/api/dashboard");
    setRoster(data.roster);
    setPendingMacros(data.pending_macros ?? []);
    setCoaches(data.coaches);
    setForm((current) => ({ ...current, coach_id: current.coach_id || data.coaches[0]?.id || "" }));
  }

  useEffect(() => {
    void load().catch((err: Error) => setError(err.message));
  }, []);

  async function addClient(event: React.FormEvent) {
    event.preventDefault();
    await api("/api/clients", { method: "POST", body: JSON.stringify(form) });
    setOpen(false);
    setForm({ name: "", email: "", coach_id: coaches[0]?.id || "", membership: "coaching" });
    await load();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Coach dashboard</p>
          <h1 className="display text-4xl">Client roster</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setOpen((value) => !value)}>
          Add client
        </button>
      </div>
      {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
      {pendingMacros.length > 0 && (
        <section className="card space-y-2 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9a5b12]">Macro requests</p>
          {pendingMacros.map((row) => (
            <Link key={row.id} href={`/coach/clients/${row.client_id}?tab=food`} className="block rounded-2xl bg-cream px-3 py-2 text-sm font-bold">
              {row.client_name} · {row.request_type === "permission" ? "Wants to edit macros" : "Proposed new macros"}
            </Link>
          ))}
        </section>
      )}
      {open && (
        <form className="card grid gap-3 p-4" onSubmit={(event) => void addClient(event)}>
          <input className="field" placeholder="Client name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="field" placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <select className="field" value={form.coach_id} onChange={(e) => setForm({ ...form, coach_id: e.target.value })}>
            {coaches.map((coach) => (
              <option key={coach.id} value={coach.id}>{coach.name}</option>
            ))}
          </select>
          <select className="field" value={form.membership} onChange={(e) => setForm({ ...form, membership: e.target.value })}>
            <option value="coaching">Active coaching</option>
            <option value="premade">Premade program</option>
          </select>
          <button className="btn btn-blush" type="submit">Save client</button>
        </form>
      )}
      <div className="grid gap-3">
        {roster.map((client) => (
          <article key={client.id} className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="display text-2xl">{client.name}</h2>
                <p className="text-sm text-muted">
                  {client.coach_name ?? "No trainer assigned"} · {client.membership === "premade" ? "Premade program" : "Coaching client"}
                </p>
              </div>
              <span className={`chip ${client.compliance === "On track" ? "bg-[#e5f3ea] text-[#2f6f4e]" : client.compliance === "At risk" ? "bg-[#f8e4e4] text-[#9b2c2c]" : "bg-[#f8ecd9] text-[#9a5b12]"}`}>
                {client.compliance}
              </span>
            </div>
            <p className="mt-3 text-sm">{client.program_name ?? "No program assigned"}{client.phase_name ? ` · ${client.phase_name}` : ""}</p>
            <p className="mt-1 text-sm text-muted">
              {client.workouts_done}/{client.workouts_expected} workouts · {client.food_days} food days · {client.habits_done} habits
              {client.unread ? ` · ${client.unread} unread` : ""}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Link className="btn btn-ghost" href={`/coach/clients/${client.id}?tab=workouts`}>Workouts</Link>
              <Link className="btn btn-ghost" href={`/coach/clients/${client.id}?tab=food`}>Food log</Link>
              <Link className="btn btn-ghost" href={`/coach/clients/${client.id}?tab=stats`}>Body stats</Link>
              <Link className="btn btn-ghost" href={`/coach/messages?client=${client.id}`}>Messages</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
