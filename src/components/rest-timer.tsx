"use client";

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

  return (
    <section
      className={`sticky top-2 z-20 space-y-3 rounded-[24px] border p-4 shadow-sm ${done ? "border-[#2f6f4e] bg-[#e5f3ea]" : "border-line bg-white"}`}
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

export function playRestChime() {
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;
  const context = new AudioContextClass();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.35);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.36);
  oscillator.onended = () => void context.close();
}
