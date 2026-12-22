"use client";

import { useEffect, useState } from "react";
import { AuthFrame } from "@/components/auth-frame";

type Role = "trainer" | "client";

export default function LoginPage() {
  const [role, setRole] = useState<Role>("trainer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [checked, setChecked] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [bootstrap, setBootstrap] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetch("/api/auth/bootstrap")
      .then((response) => response.json())
      .then((data: { available?: boolean; email?: string }) => {
        if (data.available) {
          setBootstrap(true);
          setRole("trainer");
          setEmail(data.email || "fitbodybyamy@gmail.com");
        }
      })
      .catch(() => undefined);
  }, []);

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
      if (data.needs_setup && !(bootstrap && role === "trainer" && email.trim().toLowerCase() === "fitbodybyamy@gmail.com")) {
        throw new Error("This account needs a one-time setup link from Amy.");
      }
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
      if ((needsSetup || bootstrap) && password !== confirm) throw new Error("Passwords do not match");
      const setup = needsSetup || (bootstrap && role === "trainer");
      const response = await fetch(setup ? "/api/auth/setup" : "/api/auth/login", {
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

  const creating = bootstrap && role === "trainer" && email.trim().toLowerCase() === "fitbodybyamy@gmail.com";

  return (
    <AuthFrame>
      <h1
        className="text-center text-4xl font-semibold tracking-[0.04em] text-[#f8f1ea] sm:text-5xl"
        style={{ fontFamily: "var(--font-cormorant), 'Cormorant Garamond', serif" }}
      >
        {creating ? "Open the studio" : "Welcome back"}
      </h1>
      <p className="mt-2 text-center text-sm text-[#d8c7bc]">
        {creating
          ? "Set the Admin password for Amy Brantner to begin."
          : "Sign in with the email and password for your studio account."}
      </p>
      {!creating && (
        <div className="mt-6 flex rounded-full bg-white/8 p-1 ring-1 ring-[rgba(232,166,166,0.2)]">
          {(["trainer", "client"] as const).map((item) => (
            <button
              key={item}
              type="button"
              className={`tap flex-1 rounded-full px-3 py-2 text-sm font-semibold tracking-[0.08em] ${
                role === item ? "bg-[#e8a6a6] text-[#1a1210]" : "text-[#d8c7bc]"
              }`}
              onClick={() => {
                setRole(item);
                resetStep();
              }}
            >
              {item === "trainer" ? "Trainer" : "Client"}
            </button>
          ))}
        </div>
      )}
      <form
        className="mt-6 grid gap-4"
        onSubmit={(event) => void (creating || checked ? submit(event) : lookup(event))}
      >
        {!creating && (
          <label className="grid gap-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#e8cfc4]">
            Email
            <input
              className="min-h-12 rounded-2xl border border-[rgba(232,166,166,0.22)] bg-white/6 px-4 text-base text-[#f8f1ea] outline-none ring-0 placeholder:text-white/30 focus:border-[#e8a6a6] focus:shadow-[0_0_0_3px_rgba(232,166,166,0.22)]"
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
        )}
        {(creating || checked) && (
          <label className="grid gap-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#e8cfc4]">
            {creating || needsSetup ? "Create password" : "Password"}
            <input
              className="min-h-12 rounded-2xl border border-[rgba(232,166,166,0.22)] bg-white/6 px-4 text-base text-[#f8f1ea] outline-none focus:border-[#e8a6a6] focus:shadow-[0_0_0_3px_rgba(232,166,166,0.22)]"
              type="password"
              autoComplete={creating || needsSetup ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </label>
        )}
        {(creating || (checked && needsSetup)) && (
          <label className="grid gap-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#e8cfc4]">
            Confirm password
            <input
              className="min-h-12 rounded-2xl border border-[rgba(232,166,166,0.22)] bg-white/6 px-4 text-base text-[#f8f1ea] outline-none focus:border-[#e8a6a6] focus:shadow-[0_0_0_3px_rgba(232,166,166,0.22)]"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              minLength={8}
              required
            />
          </label>
        )}
        {error && <p className="text-sm text-[#f0b4b4]">{error}</p>}
        <button
          className="mt-1 inline-flex min-h-12 items-center justify-center rounded-full bg-[#e8a6a6] px-5 text-sm font-semibold tracking-[0.14em] text-[#1a1210] uppercase shadow-[0_10px_30px_rgba(232,166,166,0.28)]"
          type="submit"
          disabled={busy}
        >
          {creating || checked ? (creating || needsSetup ? "Save and enter" : "Sign in") : "Continue"}
        </button>
      </form>
    </AuthFrame>
  );
}
