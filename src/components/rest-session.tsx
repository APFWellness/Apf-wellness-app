"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "@/components/session";
import { formatRest } from "@/components/rest-timer";
import { rememberRestSound, rememberedRestSound, unlockRestAudio } from "@/lib/rest-audio";
import { alertRestComplete } from "@/lib/rest-alert";

const STORAGE_KEY = "apf-rest-timer";

type StoredRest = {
  duration: number;
  remaining: number;
  running: boolean;
  done: boolean;
  activeKey: string | null;
  endsAt: number | null;
  workoutHref: string | null;
};

type RestSessionValue = {
  duration: number;
  remaining: number;
  running: boolean;
  done: boolean;
  activeKey: string | null;
  workoutHref: string | null;
  attachWorkout: (href: string) => void;
  chooseDuration: (seconds: number) => void;
  start: (seconds?: number, key?: string | null) => void;
  pause: () => void;
  reset: () => void;
  stop: () => void;
};

const RestSessionContext = createContext<RestSessionValue | null>(null);

function clampDuration(seconds: number) {
  return Math.max(10, Math.min(300, Math.round(seconds)));
}

function readStored(): StoredRest | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredRest;
  } catch {
    return null;
  }
}

function writeStored(value: StoredRest) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}

export function RestSessionProvider({ children }: { children: React.ReactNode }) {
  const { me } = useSession();
  const sound = me?.prefs.rest_timer_sound;
  const [duration, setDuration] = useState(60);
  const [remaining, setRemaining] = useState(60);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [workoutHref, setWorkoutHref] = useState<string | null>(null);
  const endsAt = useRef<number | null>(null);
  const runningRef = useRef(false);
  const alerted = useRef(false);
  const soundRef = useRef(sound);
  if (sound) soundRef.current = sound;
  else if (!soundRef.current) soundRef.current = rememberedRestSound();

  const persist = useCallback((next: Partial<StoredRest> = {}) => {
    writeStored({
      duration: next.duration ?? duration,
      remaining: next.remaining ?? remaining,
      running: next.running ?? running,
      done: next.done ?? done,
      activeKey: next.activeKey === undefined ? activeKey : next.activeKey,
      endsAt: next.endsAt === undefined ? endsAt.current : next.endsAt,
      workoutHref: next.workoutHref === undefined ? workoutHref : next.workoutHref,
    });
  }, [duration, remaining, running, done, activeKey, workoutHref]);

  const complete = useCallback(() => {
    if (alerted.current) return;
    alerted.current = true;
    runningRef.current = false;
    endsAt.current = null;
    setRunning(false);
    setDone(true);
    setRemaining(0);
    persist({ running: false, done: true, remaining: 0, endsAt: null });
    void alertRestComplete(soundRef.current);
  }, [persist]);

  const sync = useCallback(() => {
    if (!runningRef.current || endsAt.current == null) return;
    const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
    setRemaining(left);
    if (left <= 0) complete();
    else persist({ remaining: left });
  }, [complete, persist]);

  useEffect(() => {
    soundRef.current = sound ? rememberRestSound(sound) : rememberedRestSound();
  }, [sound]);

  useEffect(() => {
    const stored = readStored();
    if (!stored) return;
    setDuration(stored.duration || 60);
    setActiveKey(stored.activeKey);
    setWorkoutHref(stored.workoutHref);
    if (stored.running && stored.endsAt) {
      endsAt.current = stored.endsAt;
      runningRef.current = true;
      alerted.current = false;
      setRunning(true);
      setDone(false);
      const left = Math.max(0, Math.ceil((stored.endsAt - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) complete();
      return;
    }
    setRemaining(stored.remaining ?? stored.duration ?? 60);
    setRunning(false);
    setDone(Boolean(stored.done));
    // Restore once on mount so a remount cannot replay the rest alert.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!running) return;
    sync();
    const timer = window.setInterval(sync, 250);
    function onVisible() {
      sync();
    }
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [running, sync]);

  const attachWorkout = useCallback((href: string) => {
    setWorkoutHref(href);
    persist({ workoutHref: href });
  }, [persist]);

  const chooseDuration = useCallback((seconds: number) => {
    const next = clampDuration(seconds);
    runningRef.current = false;
    endsAt.current = null;
    alerted.current = false;
    setDuration(next);
    setRemaining(next);
    setRunning(false);
    setDone(false);
    persist({ duration: next, remaining: next, running: false, done: false, endsAt: null });
  }, [persist]);

  const start = useCallback((seconds = remaining || duration, key: string | null = null) => {
    const next = Math.max(1, Math.round(seconds));
    void unlockRestAudio();
    const ends = Date.now() + next * 1000;
    endsAt.current = ends;
    runningRef.current = true;
    alerted.current = false;
    setDuration(clampDuration(next));
    setRemaining(next);
    setDone(false);
    setRunning(true);
    setActiveKey(key);
    persist({
      duration: clampDuration(next),
      remaining: next,
      running: true,
      done: false,
      activeKey: key,
      endsAt: ends,
    });
  }, [duration, persist, remaining]);

  const pause = useCallback(() => {
    sync();
    runningRef.current = false;
    const left = endsAt.current == null ? remaining : Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
    endsAt.current = null;
    setRemaining(left);
    setRunning(false);
    persist({ remaining: left, running: false, endsAt: null });
  }, [persist, remaining, sync]);

  const reset = useCallback(() => {
    runningRef.current = false;
    endsAt.current = null;
    alerted.current = false;
    setRunning(false);
    setDone(false);
    setRemaining(duration);
    setActiveKey(null);
    persist({ remaining: duration, running: false, done: false, activeKey: null, endsAt: null });
  }, [duration, persist]);

  const stop = useCallback(() => {
    runningRef.current = false;
    endsAt.current = null;
    alerted.current = false;
    setRunning(false);
    setDone(false);
    setRemaining(duration);
    setActiveKey(null);
    setWorkoutHref(null);
    writeStored({
      duration,
      remaining: duration,
      running: false,
      done: false,
      activeKey: null,
      endsAt: null,
      workoutHref: null,
    });
  }, [duration]);

  const value = useMemo<RestSessionValue>(() => ({
    duration,
    remaining,
    running,
    done,
    activeKey,
    workoutHref,
    attachWorkout,
    chooseDuration,
    start,
    pause,
    reset,
    stop,
  }), [duration, remaining, running, done, activeKey, workoutHref, attachWorkout, chooseDuration, start, pause, reset, stop]);

  return <RestSessionContext.Provider value={value}>{children}</RestSessionContext.Provider>;
}

export function useRestSession() {
  const value = useContext(RestSessionContext);
  if (!value) throw new Error("Rest session is missing");
  return value;
}

export function RestAwayBanner() {
  const rest = useRestSession();
  const pathname = usePathname();
  const search = useSearchParams();
  const onWorkoutPlayer = pathname === "/client/workout" && (search.get("start") === "1" || Boolean(search.get("sessionId")));
  const [alertsOn, setAlertsOn] = useState(true);
  useEffect(() => {
    function refresh() {
      setAlertsOn(window.localStorage.getItem("apf-notifications") !== "0");
    }
    refresh();
    window.addEventListener("apf-notifications-changed", refresh);
    return () => window.removeEventListener("apf-notifications-changed", refresh);
  }, []);
  if (!alertsOn || onWorkoutPlayer || !rest.workoutHref || (!rest.running && !rest.done)) return null;
  return (
    <Link
      href={rest.workoutHref}
      className={`fixed inset-x-3 z-40 rounded-2xl border px-4 py-3 shadow-lg ${
        rest.done ? "border-[#2f6f4e] bg-[#e5f3ea]" : "border-line bg-white"
      }`}
      style={{ bottom: "calc(76px + env(safe-area-inset-bottom))" }}
    >
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Rest timer</p>
      <p className="font-bold">
        {rest.done ? "Rest complete" : `Rest ${formatRest(rest.remaining)}`}
      </p>
    </Link>
  );
}
