"use client";

export type WorkoutCelebration = {
  improved: boolean;
  headline: string;
  items: { kind: string; text: string }[];
  completed_count?: number;
  milestone?: number | null;
};

export function WorkoutCelebrationScreen({
  workoutName,
  celebration,
  onDone,
}: {
  workoutName: string;
  celebration: WorkoutCelebration;
  onDone: () => void;
}) {
  const hasPr = celebration.items.some((item) => item.kind === "weight_pr" || item.kind === "volume_pr");
  const milestone = celebration.milestone ?? null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center">
      <div className="card relative max-h-[92dvh] w-full max-w-lg overflow-y-auto p-5 text-center">
        {hasPr || milestone ? <Sparkles /> : null}
        <CelebrationArt />
        {milestone ? (
          <p className="mx-auto mt-3 inline-flex rounded-full bg-charcoal px-4 py-2 text-sm font-bold text-white">
            {milestone} Workouts Complete!
          </p>
        ) : null}
        <p className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-muted">{workoutName}</p>
        <h1 className="display mt-2 text-4xl">{celebration.headline}</h1>
        {celebration.improved ? (
          <ul className="mt-4 space-y-2 text-left">
            {celebration.items.map((item) => (
              <li key={item.text} className="rounded-2xl bg-cream px-3 py-2 text-sm font-bold">
                {item.text}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">Strong work today. Every session counts.</p>
        )}
        <button className="btn btn-primary mt-5 w-full" type="button" onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
}

function CelebrationArt() {
  return (
    <svg viewBox="0 0 240 150" className="mx-auto h-36 w-56" role="img" aria-label="Celebration trophy and barbell">
      <circle cx="120" cy="78" r="62" fill="#F6F2EC" />
      <path d="M78 108h84l-8 16H86z" fill="#111111" />
      <path d="M92 58h56v28c0 16-12 28-28 28s-28-12-28-28z" fill="#E8A6A6" />
      <path d="M92 66H74c0 14 8 24 18 26" fill="none" stroke="#C9A36A" strokeWidth="6" strokeLinecap="round" />
      <path d="M148 66h18c0 14-8 24-18 26" fill="none" stroke="#C9A36A" strokeWidth="6" strokeLinecap="round" />
      <rect x="108" y="108" width="24" height="10" rx="2" fill="#C9A36A" />
      <rect x="42" y="34" width="156" height="8" rx="4" fill="#111111" />
      <rect x="34" y="26" width="12" height="24" rx="3" fill="#111111" />
      <rect x="194" y="26" width="12" height="24" rx="3" fill="#111111" />
      <rect x="24" y="30" width="8" height="16" rx="2" fill="#C97B7B" />
      <rect x="208" y="30" width="8" height="16" rx="2" fill="#C97B7B" />
      <path d="M120 28l4 10 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z" fill="#C9A36A" />
    </svg>
  );
}

function Sparkles() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {["12%", "28%", "46%", "63%", "81%"].map((left, index) => (
        <span
          key={left}
          className="celebration-spark"
          style={{ left, animationDelay: `${index * 0.18}s` }}
        />
      ))}
    </div>
  );
}
