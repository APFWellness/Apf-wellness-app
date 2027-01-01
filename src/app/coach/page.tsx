"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { formatStudioDate } from "@/lib/dates";

type Person = { id: string; name: string; detail?: string; percent?: number };

type Overview = {
  today: string;
  trainer_name: string;
  manager: boolean;
  client_count: number;
  attention: {
    incomplete: Person[];
    missed_check_ins: Person[];
    inactive: Person[];
    follow_ups: Person[];
    personal_bests: Person[];
  };
  activities: {
    id: string;
    kind: string;
    client_id: string;
    client_name: string;
    action: string;
    subject: string;
    at: string;
    href: string;
  }[];
  messages: { unread: number; clients: Person[] };
  nutrition: { low: Person[]; high: Person[] };
  phases: { expiring: Person[]; expired: Person[] };
  workouts: { low: Person[]; high: Person[] };
};

const attentionCards = [
  { key: "incomplete", label: "Incomplete setups", field: "incomplete" as const },
  { key: "missed-check-ins", label: "Missed check-ins", field: "missed_check_ins" as const },
  { key: "inactive", label: "Inactive clients", field: "inactive" as const },
  { key: "follow-ups", label: "Follow-ups due", field: "follow_ups" as const },
  { key: "personal-bests", label: "New personal bests", field: "personal_bests" as const },
];

const activityFilters = [
  { key: "all", label: "All events" },
  { key: "workout", label: "Workouts" },
  { key: "check-in", label: "Check-ins" },
  { key: "measurements", label: "Measurements" },
  { key: "pr", label: "Personal bests" },
  { key: "nutrition", label: "Nutrition" },
  { key: "message", label: "Messages" },
];

function greeting(name: string) {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "America/Los_Angeles" }).format(new Date()),
  );
  const first = name.trim().split(/\s+/)[0] || "there";
  if (hour < 12) return `Good morning, ${first}`;
  if (hour < 17) return `Good afternoon, ${first}`;
  return `Good evening, ${first}`;
}

function when(value: string) {
  const then = Date.parse(value);
  if (!Number.isFinite(then)) return value;
  const minutes = Math.round((Date.now() - then) / 60000);
  if (minutes < 60) return `${Math.max(1, minutes)}m ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h ago`;
  return formatStudioDate(value.slice(0, 10));
}

function Avatars({ people }: { people: Person[] }) {
  const shown = people.slice(0, 4);
  const extra = people.length - shown.length;
  if (people.length === 0) return <p className="text-sm text-muted">No clients in this group.</p>;
  return (
    <div className="flex items-center">
      {shown.map((person) => (
        <Link
          key={person.id}
          href={`/coach/clients/${person.id}`}
          className="tap -ml-2 flex h-10 w-10 items-center justify-center rounded-full border border-white bg-charcoal text-xs font-bold text-cream first:ml-0"
          title={person.name}
        >
          {person.name.slice(0, 1)}
        </Link>
      ))}
      {extra > 0 ? <span className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full bg-cream text-xs font-bold">+{extra}</span> : null}
    </div>
  );
}

function OverviewPage() {
  const params = useSearchParams();
  const attentionKey = params.get("attention") || "";
  const [scope, setScope] = useState("all");
  const [eventFilter, setEventFilter] = useState("all");
  const [nutritionTab, setNutritionTab] = useState<"low" | "high">("low");
  const [phaseTab, setPhaseTab] = useState<"expiring" | "expired">("expiring");
  const [workoutTab, setWorkoutTab] = useState<"low" | "high">("low");
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const query = scope === "mine" ? "?scope=mine" : "";
    void api<Overview>(`/api/overview${query}`)
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, [scope]);

  const attentionList = useMemo(() => {
    if (!data || !attentionKey) return null;
    const card = attentionCards.find((item) => item.key === attentionKey);
    if (!card) return null;
    return { label: card.label, people: data.attention[card.field] };
  }, [attentionKey, data]);

  const activities = (data?.activities ?? []).filter((item) => eventFilter === "all" || item.kind === eventFilter);
  const nutritionPeople = data?.nutrition[nutritionTab] ?? [];
  const phasePeople = data?.phases[phaseTab] ?? [];
  const workoutPeople = data?.workouts[workoutTab] ?? [];
  const attentionTotal = data
    ? new Set(
        [
          ...data.attention.incomplete,
          ...data.attention.missed_check_ins,
          ...data.attention.inactive,
          ...data.attention.follow_ups,
          ...data.attention.personal_bests,
        ].map((person) => person.id),
      ).size
    : 0;

  return (
    <div className="overview-page space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Trainer overview</p>
          <h1 className="overview-display text-4xl text-charcoal">{data ? greeting(data.trainer_name) : "Overview"}</h1>
          <p className="mt-1 text-sm text-muted">
            {data ? `${formatStudioDate(data.today, "long")}. ${attentionTotal} clients need your attention today.` : "Loading the studio overview…"}
          </p>
        </div>
        {data?.manager ? (
          <label className="grid gap-1 text-sm font-bold">
            Client filter
            <select className="field" value={scope} onChange={(event) => setScope(event.target.value)}>
              <option value="all">All clients</option>
              <option value="mine">My clients only</option>
            </select>
          </label>
        ) : null}
      </div>
      {error ? <p className="text-sm text-[#9b2c2c]">{error}</p> : null}

      {attentionList ? (
        <section className="card space-y-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="overview-display text-3xl">{attentionList.label}</h2>
            <Link href="/coach" className="btn btn-ghost">Back to overview</Link>
          </div>
          {attentionList.people.length === 0 ? <p className="text-sm text-muted">No clients in this group.</p> : null}
          {attentionList.people.map((person) => (
            <Link key={person.id} href={`/coach/clients/${person.id}`} className="block rounded-2xl bg-cream px-3 py-3">
              <p className="font-bold">{person.name}</p>
              {person.detail ? <p className="text-sm text-muted">{person.detail}</p> : null}
            </Link>
          ))}
        </section>
      ) : (
        <>
          <section className="card p-4">
            <h2 className="overview-display text-3xl">Needs attention</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
              {attentionCards.map((card) => {
                const count = data?.attention[card.field].length ?? 0;
                return (
                  <Link key={card.key} href={`/coach?attention=${card.key}`} className="rounded-2xl bg-cream px-3 py-4">
                    <p className="overview-display text-4xl text-charcoal">{count}</p>
                    <p className="mt-1 text-sm font-bold">{card.label}</p>
                  </Link>
                );
              })}
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="card flex max-h-[42rem] flex-col p-4 lg:row-span-2">
              <h2 className="overview-display text-3xl">Recent activities</h2>
              <label className="mt-3 grid gap-1 text-sm font-bold">
                Event filter
                <select className="field" value={eventFilter} onChange={(event) => setEventFilter(event.target.value)}>
                  {activityFilters.map((filter) => (
                    <option key={filter.key} value={filter.key}>{filter.label}</option>
                  ))}
                </select>
              </label>
              <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto">
                {activities.length === 0 ? <p className="text-sm text-muted">No recent activity for this filter.</p> : null}
                {activities.map((item) => (
                  <article key={item.id} className="rounded-2xl bg-cream px-3 py-3">
                    <Link href={`/coach/clients/${item.client_id}`} className="font-bold">{item.client_name}</Link>
                    <p className="text-sm">
                      {item.action}{" "}
                      <Link href={item.href} className="font-bold">{item.subject}</Link>
                    </p>
                    <p className="text-xs text-muted">{when(item.at)}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className="card space-y-3 p-4">
              <h2 className="overview-display text-3xl">Messages</h2>
              <p className="overview-display text-4xl">{data?.messages.unread ?? 0}</p>
              <p className="text-sm text-muted">Unread messages</p>
              <Avatars people={data?.messages.clients ?? []} />
              <Link href="/coach/messages" className="font-bold text-charcoal">View messages</Link>
            </section>

            <section className="card space-y-3 p-4">
              <h2 className="overview-display text-3xl">Nutrition compliance</h2>
              <div className="flex gap-2">
                <button className={`btn ${nutritionTab === "low" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setNutritionTab("low")}>Low</button>
                <button className={`btn ${nutritionTab === "high" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setNutritionTab("high")}>High</button>
              </div>
              <p className="overview-display text-4xl">{nutritionPeople.length}</p>
              <p className="text-sm text-muted">{nutritionTab === "low" ? "Logged food on 0-71% of the last 7 days" : "Logged food on 85-100% of the last 7 days"}</p>
              <Avatars people={nutritionPeople} />
              <Link href="/coach/clients" className="font-bold">View clients</Link>
            </section>

            <section className="card space-y-3 p-4">
              <h2 className="overview-display text-3xl">Training phases</h2>
              <div className="flex gap-2">
                <button className={`btn ${phaseTab === "expiring" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setPhaseTab("expiring")}>Expiring</button>
                <button className={`btn ${phaseTab === "expired" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setPhaseTab("expired")}>Expired</button>
              </div>
              <p className="overview-display text-4xl">{phasePeople.length}</p>
              <p className="text-sm text-muted">{phaseTab === "expiring" ? "Expiring in 7 days or less, with no new program lined up" : "Current program has ended"}</p>
              <Avatars people={phasePeople} />
              <Link href="/coach/clients" className="font-bold">View clients</Link>
            </section>

            <section className="card space-y-3 p-4">
              <h2 className="overview-display text-3xl">Workout compliance</h2>
              <div className="flex gap-2">
                <button className={`btn ${workoutTab === "low" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setWorkoutTab("low")}>Low</button>
                <button className={`btn ${workoutTab === "high" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setWorkoutTab("high")}>High</button>
              </div>
              <p className="overview-display text-4xl">{workoutPeople.length}</p>
              <p className="text-sm text-muted">{workoutTab === "low" ? "Completed 0-50% of scheduled workouts in the last 7 days" : "Completed 90-100% of scheduled workouts in the last 7 days"}</p>
              <Avatars people={workoutPeople} />
              <Link href="/coach/clients" className="font-bold">View clients</Link>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

export default function CoachOverviewPage() {
  return (
    <Suspense fallback={<p>Loading overview…</p>}>
      <OverviewPage />
    </Suspense>
  );
}
