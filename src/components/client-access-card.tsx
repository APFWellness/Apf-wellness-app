"use client";

import { useState } from "react";
import { api } from "@/lib/api";

export function ClientAccessCard({
  clientId,
  status,
  onChanged,
}: {
  clientId: string;
  status: string;
  onChanged: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const inactive = status === "inactive";

  async function apply() {
    setError("");
    try {
      await api(`/api/clients/${clientId}/${inactive ? "reactivate" : "deactivate"}`, { method: "POST" });
      setConfirm(false);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update this client");
    }
  }

  return (
    <section className="card space-y-3 p-4">
      <h2 className="display text-2xl">{inactive ? "Inactive client" : "Client access"}</h2>
      <p className="text-sm text-muted">
        {inactive
          ? "This client cannot sign in. Their workouts, nutrition, photos, and messages are still saved."
          : "Deactivating stops sign-in right away and keeps every workout, measurement, photo, and message."}
      </p>
      {error ? <p className="text-sm font-bold text-[#9b2c2c]">{error}</p> : null}
      {inactive ? (
        <button className="btn btn-primary" type="button" onClick={() => void apply()}>
          Reactivate Client
        </button>
      ) : confirm ? (
        <div className="space-y-2">
          <p className="text-sm font-bold">Deactivate this client? Login and app access stop immediately. All of their data stays saved.</p>
          <button className="btn btn-primary w-full" type="button" onClick={() => void apply()}>
            Confirm deactivate
          </button>
          <button className="btn btn-ghost w-full" type="button" onClick={() => setConfirm(false)}>
            Keep active
          </button>
        </div>
      ) : (
        <button className="btn btn-ghost" type="button" onClick={() => setConfirm(true)}>
          Deactivate Client
        </button>
      )}
    </section>
  );
}
