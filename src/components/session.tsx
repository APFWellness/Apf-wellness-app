"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

export type Me = {
  viewer: { name: string; email: string; simulated: boolean; role?: string; kind?: "trainer" | "client" };
  prefs: { view_mode: "coach" | "client"; active_client_id: string | null; rest_timer_sound?: string };
  clients: { id: string; name: string }[];
  today: string;
  signed_out?: boolean;
};

type SessionValue = {
  me: Me | null;
  error: string;
  signedOut: boolean;
  refresh: () => Promise<void>;
  setView: (mode: "coach" | "client") => Promise<void>;
  setClient: (id: string) => Promise<void>;
  signOut: () => Promise<void>;
  ready: boolean;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState("");
  const [signedOut, setSignedOut] = useState(false);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const data = await api<Me>("/api/me");
      if (data.signed_out) {
        setMe(null);
        setSignedOut(true);
        setError("");
        return;
      }
      setMe(data);
      setSignedOut(false);
      setError("");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not load the studio";
      if (message === "Sign in required") {
        setMe(null);
        setSignedOut(true);
        setError("");
        return;
      }
      setMe(null);
      setError(message);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const setView = useCallback(
    async (mode: "coach" | "client") => {
      const data = await api<Me>("/api/prefs", {
        method: "POST",
        body: JSON.stringify({ view_mode: mode }),
      });
      setMe(data);
    },
    [],
  );

  const setClient = useCallback(async (id: string) => {
    const data = await api<Me>("/api/prefs", {
      method: "POST",
      body: JSON.stringify({ active_client_id: id }),
    });
    setMe(data);
  }, []);

  const signOut = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setMe(null);
    setSignedOut(true);
    window.location.replace("/logout");
  }, []);

  const value = useMemo(
    () => ({ me, error, signedOut, refresh, setView, setClient, signOut, ready }),
    [me, error, signedOut, refresh, setView, setClient, signOut, ready],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("SessionProvider missing");
  return value;
}
