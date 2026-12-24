"use client";

import { useEffect, useState } from "react";

const REST_STEPS = Array.from({ length: 30 }, (_, index) => (index + 1) * 10);

export function formatRest(seconds: number) {
  const safe = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

export function RestTimer({
  duration,
  remaining,
  running,
  done,
  onDuration,
  onStart,
  onPause,
  onReset,
}: {
  duration: number;
  remaining: number;
  running: boolean;
  done: boolean;
  onDuration: (seconds: number) => void;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
}) {
  const options = REST_STEPS.includes(duration) ? REST_STEPS : [...REST_STEPS, duration].sort((a, b) => a - b);
  const [stickyTop, setStickyTop] = useState(124);

  useEffect(() => {
    const header = document.getElementById("app-header");
    if (!header) return;
    const update = () => setStickyTop(Math.ceil(header.getBoundingClientRect().height) + 8);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <section
      className={`sticky z-20 space-y-3 rounded-[24px] border p-4 shadow-sm ${done ? "border-[#2f6f4e] bg-[#e5f3ea]" : "border-line bg-white"}`}
      style={{ top: stickyTop }}
      aria-live="polite"
    >
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Rest timer</p>
          <p className="display text-4xl">{formatRest(remaining)}</p>
        </div>
        <p className="text-sm font-bold">{done ? "Rest complete" : running ? "Counting down" : "Ready"}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn btn-ghost" type="button" onClick={() => onDuration(Math.max(10, duration - 10))} aria-label="Decrease rest by 10 seconds">
          −10s
        </button>
        <select
          className="field max-w-28"
          aria-label="Rest duration"
          value={duration}
          onChange={(event) => onDuration(Number(event.target.value))}
        >
          {options.map((seconds) => (
            <option key={seconds} value={seconds}>
              {formatRest(seconds)}
            </option>
          ))}
        </select>
        <button className="btn btn-ghost" type="button" onClick={() => onDuration(Math.min(300, duration + 10))} aria-label="Increase rest by 10 seconds">
          +10s
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button className="btn btn-primary" type="button" onClick={onStart} disabled={running}>
          Start
        </button>
        <button className="btn btn-ghost" type="button" onClick={onPause} disabled={!running}>
          Pause
        </button>
        <button className="btn btn-ghost" type="button" onClick={onReset}>
          Reset
        </button>
      </div>
    </section>
  );
}

export function playRestChime(sound = "chime") {
  if (sound === "silent") return;
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;
  const context = new AudioContextClass();
  const now = context.currentTime;

  function tone(frequency: number, start: number, duration: number, type: OscillatorType, peak: number) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, now + start);
    gain.gain.exponentialRampToValueAtTime(peak, now + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now + start);
    oscillator.stop(now + start + duration + 0.02);
  }

  if (sound === "bell") {
    tone(660, 0, 0.7, "triangle", 0.09);
    tone(990, 0.02, 0.55, "sine", 0.04);
  } else if (sound === "double") {
    tone(740, 0, 0.18, "sine", 0.08);
    tone(740, 0.24, 0.22, "sine", 0.08);
  } else if (sound === "pulse") {
    tone(220, 0, 0.28, "sine", 0.1);
    tone(196, 0.32, 0.34, "sine", 0.08);
  } else {
    tone(880, 0, 0.35, "sine", 0.08);
  }

  window.setTimeout(() => void context.close(), 900);
}
