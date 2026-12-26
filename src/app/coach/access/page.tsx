"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/components/session";
import { PasswordField } from "@/components/password-field";
import { isManagerRole, roleLabel } from "@/lib/client-access";

type Account = {
  id: string;
  name: string;
  email: string;
  role?: string;
  password_set: boolean;
  client_id?: string;
  assigned_trainer_id?: string | null;
  status?: string;
};

export default function AccessPage() {
  const { me } = useSession();
  const [trainers, setTrainers] = useState<Account[]>([]);
  const [clients, setClients] = useState<Account[]>([]);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [passwords, setPasswords] = useState<Record<string, string>>({});
  const [member, setMember] = useState({ name: "", email: "", role: "Trainer" });

  async function load() {
    const data = await api<{ trainers: Account[]; clients: Account[] }>("/api/access");
    setTrainers(data.trainers);
    setClients(data.clients);
  }

  useEffect(() => {
    void load().catch((err: Error) => setError(err.message));
  }, []);

  async function createLink(accountType: "trainer" | "client", accountId: string) {
    setError("");
    setCopied(false);
    try {
      const data = await api<{ path: string }>("/api/access/setup-link", {
        method: "POST",
        body: JSON.stringify({ account_type: accountType, account_id: accountId }),
      });
      setLink(`${window.location.origin}${data.path}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create that setup link");
    }
  }

  async function setPassword(accountType: "trainer" | "client", accountId: string) {
    setError("");
    try {
      await api("/api/access/password", {
        method: "POST",
        body: JSON.stringify({
          account_type: accountType,
          account_id: accountId,
          password: passwords[accountId] || "",
        }),
      });
      setPasswords((current) => ({ ...current, [accountId]: "" }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that password");
    }
  }

  if (me && !isManagerRole(me.viewer.role)) {
    return <p className="text-sm text-muted">Manager access is required to manage studio logins.</p>;
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Managers</p>
        <h1 className="display text-4xl">Team & Client Access</h1>
        <p className="mt-2 text-sm text-muted">
          Set a team member as Manager or Trainer, create a one-time setup link, or set a password.
        </p>
      </div>
      {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
      {link && (
        <div className="card grid gap-2 p-4">
          <p className="text-sm font-bold">One-time setup link</p>
          <input className="field" readOnly value={link} />
          <button
            className="btn btn-blush"
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(link).then(() => setCopied(true));
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      )}
      <form
        className="card grid gap-3 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          setError("");
          void api("/api/access/trainer", { method: "POST", body: JSON.stringify(member) })
            .then(() => {
              setMember({ name: "", email: "", role: "Trainer" });
              return load();
            })
            .catch((err: Error) => setError(err.message));
        }}
      >
        <h2 className="display text-2xl">Add team member</h2>
        <input className="field" placeholder="Name" value={member.name} onChange={(e) => setMember({ ...member, name: e.target.value })} required />
        <input className="field" placeholder="Email" type="email" value={member.email} onChange={(e) => setMember({ ...member, email: e.target.value })} required />
        <select className="field" value={member.role} onChange={(e) => setMember({ ...member, role: e.target.value })}>
          <option value="Trainer">Trainer</option>
          <option value="Manager">Manager</option>
        </select>
        <button className="btn btn-primary" type="submit">Add team member</button>
      </form>
      <AccessGroup
        title="Team"
        accounts={trainers}
        accountType="trainer"
        passwords={passwords}
        onPassword={(id, value) => setPasswords((current) => ({ ...current, [id]: value }))}
        onLink={createLink}
        onSet={setPassword}
        onRole={async (accountId, role) => {
          setError("");
          try {
            await api("/api/access/role", { method: "POST", body: JSON.stringify({ account_id: accountId, role }) });
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not change that role");
          }
        }}
      />
      <AccessGroup
        title="Clients"
        accounts={clients}
        accountType="client"
        trainers={trainers}
        passwords={passwords}
        onPassword={(id, value) => setPasswords((current) => ({ ...current, [id]: value }))}
        onLink={createLink}
        onSet={setPassword}
        onAssigned={async (clientId, trainerId) => {
          await api(`/api/clients/${clientId}`, {
            method: "PATCH",
            body: JSON.stringify({ assigned_trainer_id: trainerId }),
          });
          await load();
        }}
        onAccess={async (clientId, active) => {
          await api(`/api/clients/${clientId}/${active ? "reactivate" : "deactivate"}`, { method: "POST" });
          await load();
        }}
      />
    </div>
  );
}

function AccessGroup({
  title,
  accounts,
  accountType,
  passwords,
  trainers = [],
  onPassword,
  onLink,
  onSet,
  onAssigned,
  onRole,
  onAccess,
}: {
  title: string;
  accounts: Account[];
  accountType: "trainer" | "client";
  passwords: Record<string, string>;
  trainers?: Account[];
  onPassword: (id: string, value: string) => void;
  onLink: (accountType: "trainer" | "client", accountId: string) => Promise<void>;
  onSet: (accountType: "trainer" | "client", accountId: string) => Promise<void>;
  onAssigned?: (clientId: string, trainerId: string) => Promise<void>;
  onRole?: (accountId: string, role: string) => Promise<void>;
  onAccess?: (clientId: string, active: boolean) => Promise<void>;
}) {
  return (
    <section className="space-y-3">
      <h2 className="display text-2xl">{title}</h2>
      {accounts.map((account) => (
        <article key={account.id} className="card grid gap-3 p-4">
          <div>
            <h3 className="display text-2xl">{account.name}</h3>
            <p className="text-sm text-muted">
              {account.email || "No email"} · {accountType === "trainer" ? roleLabel(account.role) : "Client"} ·{" "}
              {account.password_set ? "Password set" : "No password yet"}
              {account.status === "inactive" ? " · Inactive" : ""}
            </p>
          </div>
          {accountType === "trainer" && onRole && (
            <label className="grid gap-1 text-sm font-bold">
              Role
              <select
                className="field"
                value={isManagerRole(account.role) ? "Manager" : "Trainer"}
                onChange={(event) => void onRole(account.id, event.target.value)}
              >
                <option value="Manager">Manager</option>
                <option value="Trainer">Trainer</option>
              </select>
            </label>
          )}
          {accountType === "client" && account.client_id && onAssigned && (
            <label className="grid gap-1 text-sm font-bold">
              Assigned Trainer
              <select
                className="field"
                value={account.assigned_trainer_id ?? ""}
                onChange={(event) => void onAssigned(account.client_id!, event.target.value)}
              >
                <option value="">Unassigned (All Trainers)</option>
                {trainers.map((trainer) => (
                  <option key={trainer.id} value={trainer.id}>{trainer.name}</option>
                ))}
              </select>
            </label>
          )}
          <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
            <PasswordField
              placeholder="Set or reset password"
              minLength={8}
              value={passwords[account.id] || ""}
              onChange={(value) => onPassword(account.id, value)}
            />
            <button className="btn btn-primary" type="button" onClick={() => void onSet(accountType, account.id)}>
              Set password
            </button>
            <button className="btn btn-ghost" type="button" onClick={() => void onLink(accountType, account.id)}>
              Create setup link
            </button>
          </div>
          {accountType === "client" && account.client_id && onAccess ? (
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                if (account.status !== "inactive" && !window.confirm("Deactivate this client? Login and app access stop immediately. All of their data stays saved.")) return;
                void onAccess(account.client_id!, account.status === "inactive");
              }}
            >
              {account.status === "inactive" ? "Reactivate Client" : "Deactivate Client"}
            </button>
          ) : null}
        </article>
      ))}
    </section>
  );
}
