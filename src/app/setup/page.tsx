"use client";

import { useEffect, useState } from "react";
import { AuthFrame } from "@/components/auth-frame";

export default function SetupPage() {
  const [token, setToken] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [accountType, setAccountType] = useState<"trainer" | "client">("trainer");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("token") || "";
    setToken(value);
    if (!value) {
      setError("This setup link is missing.");
      setReady(true);
      return;
    }
    void fetch(`/api/auth/setup-token?token=${encodeURIComponent(value)}`)
      .then(async (response) => {
        const data = (await response.json()) as {
          error?: string;
          name?: string;
          role?: string;
          account_type?: "trainer" | "client";
        };
        if (!response.ok) throw new Error(data.error || "This setup link is invalid or has expired");
        setName(data.name || "");
        setRole(data.role || "");
        setAccountType(data.account_type === "client" ? "client" : "trainer");
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setReady(true));
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (password !== confirm) throw new Error("Passwords do not match");
      const response = await fetch("/api/auth/setup-token", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not save that password");
      window.location.href = accountType === "client" ? "/client" : "/coach";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that password");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame>
      <h1
        className="text-center text-4xl font-semibold tracking-[0.04em] text-[#f8f1ea] sm:text-5xl"
        style={{ fontFamily: "var(--font-cormorant), 'Cormorant Garamond', serif" }}
      >
        Create your password
      </h1>
      <p className="mt-2 text-center text-sm text-[#d8c7bc]">
        {ready && name ? `${name} · ${role}` : "Checking your one-time setup link…"}
      </p>
      {ready && name ? (
        <form className="mt-6 grid gap-4" onSubmit={(event) => void submit(event)}>
          <label className="grid gap-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#e8cfc4]">
            Password
            <input
              className="min-h-12 rounded-2xl border border-[rgba(232,166,166,0.22)] bg-white/6 px-4 text-base text-[#f8f1ea] outline-none focus:border-[#e8a6a6] focus:shadow-[0_0_0_3px_rgba(232,166,166,0.22)]"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </label>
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
          {error && <p className="text-sm text-[#f0b4b4]">{error}</p>}
          <button
            className="mt-1 inline-flex min-h-12 items-center justify-center rounded-full bg-[#e8a6a6] px-5 text-sm font-semibold tracking-[0.14em] text-[#1a1210] uppercase shadow-[0_10px_30px_rgba(232,166,166,0.28)]"
            type="submit"
            disabled={busy}
          >
            Save and enter
          </button>
        </form>
      ) : (
        error && <p className="mt-6 text-center text-sm text-[#f0b4b4]">{error}</p>
      )}
    </AuthFrame>
  );
}
