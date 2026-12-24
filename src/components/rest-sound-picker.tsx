"use client";

import { useState } from "react";
import { playRestChime } from "@/components/rest-timer";
import { useSession } from "@/components/session";
import { api } from "@/lib/api";
import { REST_TIMER_SOUNDS, normalizeRestTimerSound, type RestTimerSound } from "@/lib/rest-sounds";

export function RestSoundPicker() {
  const { me, refresh } = useSession();
  const selected = normalizeRestTimerSound(me?.prefs.rest_timer_sound);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function choose(sound: RestTimerSound) {
    setSaving(true);
    setMessage("");
    try {
      await api("/api/prefs", { method: "POST", body: JSON.stringify({ rest_timer_sound: sound }) });
      await refresh();
      playRestChime(sound);
      setMessage("Saved to your profile.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save that sound");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card space-y-3 p-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Rest timer</p>
        <h2 className="display text-2xl">Notification sound</h2>
        <p className="text-sm text-muted">Choose the sound that plays when your rest timer ends. Preview any choice before you save it.</p>
      </div>
      <div className="space-y-2">
        {REST_TIMER_SOUNDS.map((sound) => (
          <div key={sound.id} className="flex items-center justify-between gap-3 rounded-2xl bg-cream px-3 py-2">
            <button
              className="tap flex-1 text-left font-bold"
              type="button"
              disabled={saving}
              onClick={() => void choose(sound.id)}
            >
              {sound.label}
              {selected === sound.id ? " · Selected" : ""}
            </button>
            <button className="btn btn-ghost" type="button" onClick={() => playRestChime(sound.id)}>
              Preview
            </button>
          </div>
        ))}
      </div>
      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </section>
  );
}
