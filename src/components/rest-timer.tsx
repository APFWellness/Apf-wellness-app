"use client";

import { useEffect, useState } from "react";
export { playRestChime, unlockRestAudio } from "@/lib/rest-audio";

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
      className={`rest-timer sticky z-20 rounded-[16px] border shadow-sm ${done ? "border-[#2f6f4e] bg-[#e5f3ea]" : "border-line bg-white"}`}
      style={{ top: stickyTop }}
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Rest timer</p>
          <p className="display text-[15px] leading-none">{formatRest(remaining)}</p>
        </div>
        <p className="text-[11px] font-bold">{done ? "Rest complete" : running ? "Counting down" : "Ready"}</p>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <button className="btn btn-ghost" type="button" onClick={() => onDuration(Math.max(10, duration - 10))} aria-label="Decrease rest by 10 seconds">
          −10s
        </button>
        <select
          className="field"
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

