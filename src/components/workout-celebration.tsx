"use client";

export type WorkoutCelebration = {
  improved: boolean;
  headline: string;
  items: { kind: string; text: string }[];
  completed_count?: number;
  milestone?: number | null;
};

type CrestKind = "milestone" | "pr" | "complete";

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
  const crest: CrestKind = milestone ? "milestone" : celebration.improved || hasPr ? "pr" : "complete";
  const eyebrow = milestone ? "Milestone" : celebration.improved ? "New marks" : "Session complete";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#111111]/50 p-4 sm:items-center">
      <div className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-[#111111]/15 bg-[#F6F2EC] px-5 pb-5 pt-6 text-center shadow-[0_24px_60px_rgba(17,17,17,0.18)]">
        <div className="pointer-events-none absolute inset-3 rounded-[22px] border border-[#111111]/10" aria-hidden="true" />
        <CelebrationCrest kind={crest} milestone={milestone} />
        {milestone ? (
          <p className="celebration-serif relative mx-auto mt-4 inline-flex items-center gap-2 rounded-full border border-[#111111]/15 bg-white px-4 py-2 text-sm tracking-[0.08em] text-[#111111]">
            <MilestoneMedallion mark={milestone} size={28} />
            {milestone} Workouts Complete!
          </p>
        ) : null}
        <p className="relative mt-4 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#6b645c]">{eyebrow}</p>
        <p className="relative mt-2 text-xs uppercase tracking-[0.18em] text-[#6b645c]">{workoutName}</p>
        <h1 className="celebration-serif relative mt-2 text-[2.15rem] leading-tight tracking-[0.01em] text-[#111111]">
          {celebration.headline}
        </h1>
        {celebration.improved ? (
          <ul className="relative mt-5 space-y-2 text-left">
            {celebration.items.map((item) => (
              <li key={item.text} className="flex items-start gap-3 rounded-2xl border border-[#111111]/10 bg-white px-3 py-3 text-sm text-[#111111]">
                <ImprovementMark kind={item.kind} />
                <span className="pt-0.5 font-medium leading-snug">{item.text}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="relative mt-4 text-sm leading-relaxed text-[#6b645c]">Strong work today. Every session counts.</p>
        )}
        <button
          className="celebration-serif relative mt-6 w-full rounded-full border border-[#111111] bg-[#111111] px-4 py-3 text-base tracking-[0.12em] text-white"
          type="button"
          onClick={onDone}
        >
          Done
        </button>
      </div>
    </div>
  );
}

export function MilestoneMedallion({ mark, size = 36 }: { mark: number; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="22.5" fill="#FFFFFF" stroke="#111111" strokeWidth="1" />
      <circle cx="24" cy="24" r="18.5" fill="#F6F2EC" stroke="#E8A6A6" strokeWidth="0.8" />
      <text x="24" y="28" textAnchor="middle" fill="#111111" fontSize={mark >= 100 ? 11 : 13} fontFamily="serif">
        {mark}
      </text>
    </svg>
  );
}

function CelebrationCrest({ kind, milestone }: { kind: CrestKind; milestone: number | null }) {
  const label =
    kind === "milestone"
      ? "Milestone seal"
      : kind === "pr"
        ? "Personal record seal"
        : "Session complete seal";
  return (
    <svg viewBox="0 0 220 168" className="relative mx-auto h-40 w-52" role="img" aria-label={label}>
      <circle cx="110" cy="84" r="70" fill="#FFFFFF" stroke="#111111" strokeWidth="1" />
      <circle cx="110" cy="84" r="62" fill="#F6F2EC" stroke="#E8A6A6" strokeWidth="0.8" />
      {kind === "milestone" ? <MilestoneCrest milestone={milestone ?? 0} /> : null}
      {kind === "pr" ? <RecordCrest /> : null}
      {kind === "complete" ? <CompleteCrest /> : null}
    </svg>
  );
}

function MilestoneCrest({ milestone }: { milestone: number }) {
  return (
    <g fill="none" stroke="#111111" strokeWidth="1">
      <path d="M58 108c8-28 18-46 52-62 34 16 44 34 52 62" />
      <path d="M66 104c6-18 14-32 44-46" stroke="#E8A6A6" />
      <path d="M154 104c-6-18-14-32-44-46" stroke="#E8A6A6" />
      <path d="M78 96c4-8 8-12 14-16M92 88c3-6 6-9 10-12M128 88c-3-6-6-9-10-12M142 96c-4-8-8-12-14-16" stroke="#F6BBB8" />
      <circle cx="110" cy="86" r="28" fill="#FFFFFF" />
      <text x="110" y="84" textAnchor="middle" fill="#111111" fontSize="18" fontFamily="serif">
        {milestone}
      </text>
      <text x="110" y="100" textAnchor="middle" fill="#6b645c" fontSize="7" letterSpacing="1.6" fontFamily="serif">
        SESSIONS
      </text>
    </g>
  );
}

function RecordCrest() {
  return (
    <g fill="none" stroke="#111111" strokeWidth="1">
      <path d="M110 38v16M110 114v16M64 84h16M140 84h16" />
      <path d="M78 52l10 10M142 52l-10 10M78 116l10-10M142 116l-10-10" stroke="#E8A6A6" />
      <path d="M110 58l8 18 18 8-18 8-8 18-8-18-18-8 18-8z" fill="#F6BBB8" stroke="#111111" />
      <circle cx="110" cy="84" r="7" fill="#FFFFFF" />
    </g>
  );
}

function CompleteCrest() {
  return (
    <g fill="none" stroke="#111111" strokeWidth="1">
      <path d="M110 48c-18 10-28 24-28 40 0 16 12 28 28 34 16-6 28-18 28-34 0-16-10-30-28-40z" fill="#FFFFFF" />
      <path d="M110 58v52" stroke="#E8A6A6" />
      <path d="M110 78c-10-2-16-8-18-16M110 78c10-2 16-8 18-16M110 96c-12 0-20-6-24-14M110 96c12 0 20-6 24-14" stroke="#F6BBB8" />
      <circle cx="110" cy="84" r="46" />
    </g>
  );
}

function ImprovementMark({ kind }: { kind: string }) {
  const pr = kind === "weight_pr" || kind === "volume_pr";
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" className="mt-0.5 shrink-0" aria-hidden="true">
      <circle cx="14" cy="14" r="13" fill="#F6F2EC" stroke="#111111" strokeWidth="0.8" />
      {pr ? (
        <path d="M14 6.5l2.1 4.6 5 .6-3.7 3.4 1 4.9L14 17.6 9.6 20l1-4.9L6.9 11.7l5-.6z" fill="#F6BBB8" stroke="#111111" strokeWidth="0.7" />
      ) : (
        <path d="M8 16.5c2.2-4.6 4.2-6.8 6-7.4 1.8.6 3.8 2.8 6 7.4" fill="none" stroke="#111111" strokeWidth="0.9" />
      )}
    </svg>
  );
}
