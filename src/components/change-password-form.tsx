"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { PasswordField } from "@/components/password-field";

export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (newPassword !== confirm) throw new Error("New passwords do not match");
      await api("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirm("");
      setMessage("Password updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change that password");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card grid max-w-md gap-3 p-5" onSubmit={(event) => void submit(event)}>
      <h2 className="display text-2xl">Change Password</h2>
      <label className="grid gap-1 text-sm font-bold">
        Current password
        <PasswordField
          autoComplete="current-password"
          value={currentPassword}
          onChange={setCurrentPassword}
          required
        />
      </label>
      <label className="grid gap-1 text-sm font-bold">
        New password
        <PasswordField
          autoComplete="new-password"
          minLength={8}
          value={newPassword}
          onChange={setNewPassword}
          required
        />
      </label>
      <label className="grid gap-1 text-sm font-bold">
        Confirm new password
        <PasswordField
          autoComplete="new-password"
          minLength={8}
          value={confirm}
          onChange={setConfirm}
          required
        />
      </label>
      {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
      {message && <p className="text-sm text-[#2f6f4e]">{message}</p>}
      <button className="btn btn-primary" type="submit" disabled={busy}>
        Save password
      </button>
    </form>
  );
}
