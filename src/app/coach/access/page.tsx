"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/components/session";

type Account = {
  id: string;
  name: string;
  email: string;
  role?: string;
  password_set: boolean;
};

export default function AccessPage() {
  const { me } = useSession();
  const [trainers, setTrainers] = useState<Account[]>([]);
  const [clients, setClients] = useState<Account[]>([]);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [passwords, setPasswords] = useState<Record<string, string>>({});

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

  if (me && me.viewer.role !== "Admin") {
    return <p className="text-sm text-muted">Admin access is required to manage studio logins.</p>;
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Admin</p>
        <h1 className="display text-4xl">Team & Client Access</h1>
        <p className="mt-2 text-sm text-muted">
          Create a one-time setup link, or set a password directly for a trainer or client.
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
      <AccessGroup
        title="Trainers"
        accounts={trainers}
        accountType="trainer"
        passwords={passwords}
        onPassword={(id, value) => setPasswords((current) => ({ ...current, [id]: value }))}
        onLink={createLink}
        onSet={setPassword}
      />
      <AccessGroup
        title="Clients"
        accounts={clients}
        accountType="client"
        passwords={passwords}
        onPassword={(id, value) => setPasswords((current) => ({ ...current, [id]: value }))}
        onLink={createLink}
        onSet={setPassword}
      />
    </div>
  );
}

function AccessGroup({
  title,
  accounts,
  accountType,
  passwords,
  onPassword,
  onLink,
  onSet,
}: {
  title: string;
  accounts: Account[];
  accountType: "trainer" | "client";
  passwords: Record<string, string>;
  onPassword: (id: string, value: string) => void;
  onLink: (accountType: "trainer" | "client", accountId: string) => Promise<void>;
  onSet: (accountType: "trainer" | "client", accountId: string) => Promise<void>;
}) {
  return (
    <section className="space-y-3">
      <h2 className="display text-2xl">{title}</h2>
      {accounts.map((account) => (
        <article key={account.id} className="card grid gap-3 p-4">
          <div>
            <h3 className="display text-2xl">{account.name}</h3>
            <p className="text-sm text-muted">
              {account.email || "No email"} · {account.role ?? "Client"} ·{" "}
              {account.password_set ? "Password set" : "No password yet"}
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
            <input
              className="field"
              type="password"
              placeholder="Set or reset password"
              minLength={8}
              value={passwords[account.id] || ""}
              onChange={(event) => onPassword(account.id, event.target.value)}
            />
            <button className="btn btn-primary" type="button" onClick={() => void onSet(accountType, account.id)}>
              Set password
            </button>
            <button className="btn btn-ghost" type="button" onClick={() => void onLink(accountType, account.id)}>
              Create setup link
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
