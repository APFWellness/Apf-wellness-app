"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type RosterClient = {
  id: string;
  name: string;
  coach_name: string;
  assigned_trainer_id?: string | null;
  assigned_trainer_name?: string | null;
  program_name: string | null;
  phase_name: string | null;
  membership: string;
  compliance: string;
  workouts_done: number;
  workouts_expected: number;
  food_days: number;
  habits_done: number;
  unread: number;
  status?: string;
};

export default function CoachRosterPage() {
  const [roster, setRoster] = useState<RosterClient[]>([]);
  const [pendingMacros, setPendingMacros] = useState<{ id: string; client_id: string; client_name: string; request_type: string }[]>([]);
  const [trainers, setTrainers] = useState<{ id: string; name: string; role: string }[]>([]);
  const [manager, setManager] = useState(false);
  const [trainerFilter, setTrainerFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", assigned_trainer_id: "", membership: "coaching" });
  const [invite, setInvite] = useState<{ name: string; text: string } | null>(null);
  const [inviteError, setInviteError] = useState("");
  const [copied, setCopied] = useState(false);
  const [invitingId, setInvitingId] = useState("");

  async function load(filter = trainerFilter, status = statusFilter) {
    const params = new URLSearchParams();
    if (filter && filter !== "all") params.set("trainer", filter);
    params.set("status", status);
    const query = `?${params.toString()}`;
    const data = await api<{
      roster: RosterClient[];
      trainers?: { id: string; name: string; role: string }[];
      manager?: boolean;
      pending_macros?: { id: string; client_id: string; client_name: string; request_type: string }[];
    }>(`/api/dashboard${query}`);
    setRoster(data.roster);
    setPendingMacros(data.pending_macros ?? []);
    setTrainers(data.trainers ?? []);
    setManager(Boolean(data.manager));
  }

  useEffect(() => {
    void load(trainerFilter, statusFilter).catch((err: Error) => setError(err.message));
  }, [trainerFilter, statusFilter]);

  async function openInvite(client: RosterClient) {
    setInviteError("");
    setCopied(false);
    setInvitingId(client.id);
    try {
      const data = await api<{ name: string; email: string; path: string; expires_in_days: number }>(`/api/clients/${client.id}/invite`, {
        method: "POST",
      });
      const origin = window.location.origin;
      const setupUrl = `${origin}${data.path}`;
      const text = [
        `Hi ${data.name},`,
        "",
        "You're invited to the APF Wellness app.",
        "",
        "1. Open your personal setup link and choose a password:",
        setupUrl,
        "",
        `2. Sign in at ${origin} with your email (${data.email}) and that password. Choose Client on the sign-in screen.`,
        "",
        "3. Add the app to your phone:",
        "On iPhone, open the link in Safari, tap Share, then Add to Home Screen.",
        "On Android, open the link in Chrome, tap the three-dot menu, then Add to Home screen or Install app.",
        "",
        "This setup link expires in 7 days.",
        "The APF Wellness app is private. You also need access to the private app before this link will open.",
      ].join("\n");
      setInvite({ name: data.name, text });
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : "Could not prepare that invite");
    } finally {
      setInvitingId("");
    }
  }

  async function copyInvite() {
    if (!invite) return;
    try {
      await navigator.clipboard.writeText(invite.text);
      setCopied(true);
    } catch {
      setInviteError("Could not copy the invite. Select the text and copy it yourself.");
    }
  }

  async function addClient(event: React.FormEvent) {
    event.preventDefault();
    await api("/api/clients", { method: "POST", body: JSON.stringify(form) });
    setOpen(false);
    setForm({ name: "", email: "", assigned_trainer_id: "", membership: "coaching" });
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
      {inviteError && !invite && <p className="text-sm text-[#9b2c2c]">{inviteError}</p>}
      {invite && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={() => setInvite(null)}>
          <div className="card w-full max-w-lg space-y-3 p-4" onClick={(event) => event.stopPropagation()}>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Client invite</p>
            <h2 className="display text-3xl">Invite {invite.name}</h2>
            <p className="rounded-2xl bg-cream p-3 text-sm">
              This app is private. {invite.name} also needs access to the private APF Wellness app before the setup link will open.
            </p>
            <textarea className="field min-h-72" rows={12} readOnly value={invite.text} aria-label={`Invite for ${invite.name}`} />
            {inviteError ? <p className="text-sm text-[#9b2c2c]">{inviteError}</p> : null}
            <button className="btn btn-blush w-full" type="button" onClick={() => void copyInvite()}>
              {copied ? "Copied" : "Copy invite"}
            </button>
            <button className="btn btn-ghost w-full" type="button" onClick={() => setInvite(null)}>
              Close
            </button>
          </div>
        </div>
      )}
      <label className="grid gap-1 text-sm font-bold">
        Client status
        <select className="field" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="all">All clients</option>
        </select>
      </label>
      {manager && (
        <label className="grid gap-1 text-sm font-bold">
          Filter by Trainer
          <select className="field" value={trainerFilter} onChange={(e) => setTrainerFilter(e.target.value)}>
            <option value="all">All Clients</option>
            <option value="unassigned">Unassigned</option>
            {trainers.map((trainer) => (
              <option key={trainer.id} value={trainer.id}>{trainer.name}</option>
            ))}
          </select>
        </label>
      )}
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
          <select className="field" value={form.assigned_trainer_id} onChange={(e) => setForm({ ...form, assigned_trainer_id: e.target.value })}>
            <option value="">Unassigned (All Trainers)</option>
            {trainers.map((trainer) => (
              <option key={trainer.id} value={trainer.id}>{trainer.name}</option>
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
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/coach/clients/${client.id}`} className="display text-2xl">{client.name}</Link>
                  {client.status === "inactive" ? <span className="chip bg-cream">Inactive</span> : null}
                  <Link
                    className="btn btn-ghost min-h-11 px-3 text-sm"
                    href={`/coach/clients/${client.id}?tab=profile`}
                    onClick={(event) => event.stopPropagation()}
                  >
                    Profile
                  </Link>
                  <button
                    className="btn btn-ghost min-h-11 px-3 text-sm"
                    type="button"
                    disabled={invitingId === client.id}
                    onClick={() => void openInvite(client)}
                  >
                    {invitingId === client.id ? "Preparing…" : "Invite"}
                  </button>
                </div>
                <p className="text-sm text-muted">
                  {client.assigned_trainer_name ?? "Unassigned (All Trainers)"} · {client.membership === "premade" ? "Premade program" : "Coaching client"}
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
            {client.unread ? (
              <p className="mt-2 inline-flex rounded-full bg-blush px-3 py-1 text-xs font-bold">{client.unread} unread</p>
            ) : null}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Link className="btn btn-ghost" href={`/coach/clients/${client.id}?tab=workouts`}>Workouts</Link>
              <Link className="btn btn-ghost" href={`/coach/clients/${client.id}?tab=food`}>Nutrition</Link>
              <Link className="btn btn-ghost" href={`/coach/clients/${client.id}?tab=calendar`}>Schedule</Link>
              <Link className="btn btn-ghost" href={`/coach/clients/${client.id}?tab=stats`}>Body stats</Link>
              <Link className="btn btn-ghost" href={`/coach/messages?client=${client.id}`}>Messages</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
