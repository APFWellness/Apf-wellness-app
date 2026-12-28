"use client";

import { useState } from "react";
import { useSession } from "@/components/session";
import { api } from "@/lib/api";
import { playRestChime, rememberRestSound, unlockRestAudio } from "@/lib/rest-audio";
import { REST_TIMER_SOUNDS, normalizeRestTimerSound, type RestTimerSound } from "@/lib/rest-sounds";

export function RestSoundPicker() {
  const { me, refresh } = useSession();
  const saved = normalizeRestTimerSound(me?.prefs.rest_timer_sound);
  const [pending, setPending] = useState<RestTimerSound | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const selected = pending ?? saved;

  async function preview(sound: RestTimerSound) {
    await unlockRestAudio();
    playRestChime(sound);
  }

  async function choose(sound: RestTimerSound) {
    setSaving(true);
    setPending(sound);
    setMessage("");
    try {
      await unlockRestAudio();
      await api("/api/prefs", { method: "POST", body: JSON.stringify({ rest_timer_sound: sound }) });
      rememberRestSound(sound);
      await refresh();
      playRestChime(sound);
      setMessage("Saved to your profile.");
    } catch (err) {
      setPending(null);
      setMessage(err instanceof Error ? err.message : "Could not save that sound");
    } finally {
      setSaving(false);
      setPending(null);
    }
  }

  return (
    <section className="card space-y-3 p-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Rest timer</p>
        <h2 className="display text-2xl">Notification sound</h2>
        <p className="text-sm text-muted">
          Choose the alert that plays when your rest timer ends. Preview a choice, then tap Select to save it.
        </p>
      </div>
      <div className="space-y-2">
        {REST_TIMER_SOUNDS.map((sound) => {
          const isSelected = selected === sound.id;
          return (
            <div
              key={sound.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl px-3 py-2 ${
                isSelected ? "bg-charcoal text-white" : "bg-cream"
              }`}
            >
              <div className="min-w-0">
                <p className="font-bold">{sound.label}</p>
                <p className={`text-xs ${isSelected ? "text-blush" : "text-muted"}`}>
                  {isSelected ? "Selected" : sound.kind === "voice" ? "Woman's voice" : "Sound"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  className={`btn ${isSelected ? "border-white/30 bg-transparent text-white" : "btn-ghost"}`}
                  type="button"
                  onClick={() => void preview(sound.id)}
                >
                  Preview
                </button>
                <button
                  className={`btn ${isSelected ? "btn-blush" : "btn-primary"}`}
                  type="button"
                  disabled={saving || isSelected}
                  onClick={() => void choose(sound.id)}
                >
                  {isSelected ? "Selected" : "Select"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </section>
  );
}
