"use client";

import { useState } from "react";

type Role = "trainer" | "client";

export default function LoginPage() {
  const [role, setRole] = useState<Role>("trainer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function resetStep() {
    setChecked(false);
    setNeedsSetup(false);
    setPassword("");
    setConfirm("");
    setError("");
  }

  async function lookup(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/lookup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const data = (await response.json()) as { error?: string; needs_setup?: boolean };
      if (!response.ok) throw new Error(data.error || "Could not check that email");
      setNeedsSetup(Boolean(data.needs_setup));
      setChecked(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check that email");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (needsSetup && password !== confirm) throw new Error("Passwords do not match");
      const response = await fetch(needsSetup ? "/api/auth/setup" : "/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not sign in");
      window.location.href = role === "client" ? "/client" : "/coach";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">APF Wellness</p>
      <h1 className="display mt-2 text-4xl">Sign in</h1>
      <div className="mt-4 flex rounded-full bg-white p-1">
        {(["trainer", "client"] as const).map((item) => (
          <button
            key={item}
            type="button"
            className={`tap flex-1 rounded-full px-3 py-2 text-sm font-bold ${role === item ? "bg-charcoal text-white" : "text-muted"}`}
            onClick={() => {
              setRole(item);
              resetStep();
            }}
          >
            {item === "trainer" ? "Trainer" : "Client"}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">
        {role === "trainer"
          ? "Amy, Katie, LaShara, and Leah can set a trainer password the first time, using the same email they signed in with, then sign in with email and password."
          : "Clients can set a password the first time, using the same email they signed in with, then sign in to their own Today, workouts, nutrition, progress, and messages."}
      </p>
      <form className="card mt-6 grid gap-3 p-5" onSubmit={(event) => void (checked ? submit(event) : lookup(event))}>
        <label className="grid gap-1 text-sm font-bold">
          Email
          <input
            className="field"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              resetStep();
            }}
            required
          />
        </label>
        {checked && (
          <label className="grid gap-1 text-sm font-bold">
            {needsSetup ? "Create your password" : "Password"}
            <input
              className="field"
              type="password"
              autoComplete={needsSetup ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </label>
        )}
        {checked && needsSetup && (
          <label className="grid gap-1 text-sm font-bold">
            Confirm password
            <input
              className="field"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              minLength={8}
              required
            />
          </label>
        )}
        {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {checked ? (needsSetup ? "Save password and sign in" : "Sign in") : "Continue"}
        </button>
      </form>
    </div>
  );
}
