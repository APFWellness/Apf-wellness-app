"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { notificationsEnabled } from "@/components/notification-toggle";
import { useSession } from "@/components/session";

type UnreadPayload = {
  unread: number;
  latest: { message_id: string; client_id: string; friend_id?: string; group_id?: string; name: string; preview: string } | null;
};

export function useUnreadCount() {
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    function onUnread(event: Event) {
      setUnread(Number((event as CustomEvent<number>).detail) || 0);
    }
    window.addEventListener("apf-unread", onUnread);
    return () => window.removeEventListener("apf-unread", onUnread);
  }, []);
  return unread;
}

export function MessageAlerts() {
  const { me } = useSession();
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const [banner, setBanner] = useState<UnreadPayload["latest"]>(null);
  const seen = useRef<string>("");

  useEffect(() => {
    if (!me || me.signed_out) return;
    let cancelled = false;

    async function poll() {
      try {
        const data = await api<UnreadPayload>("/api/messages/unread");
        if (cancelled) return;
        window.dispatchEvent(new CustomEvent("apf-unread", { detail: data.unread }));
        const latest = data.latest;
        if (!latest) {
          setBanner(null);
          return;
        }
        const viewingCoachThread = pathname.startsWith("/coach/messages") && !latest.group_id && (search.get("client") || "") === latest.client_id;
        const viewingClientThread = pathname.startsWith("/client/messages") && !latest.friend_id && !latest.group_id && !search.get("friend") && search.get("tab") !== "group";
        const viewingFriendThread = pathname.startsWith("/client/messages") && Boolean(latest.friend_id) && search.get("friend") === latest.friend_id;
        const viewingGroupThread =
          Boolean(latest.group_id) &&
          ((pathname.startsWith("/client/messages") && search.get("tab") === "group") ||
            (pathname.startsWith("/coach/messages") && search.get("group") === latest.group_id));
        const viewing = viewingCoachThread || viewingClientThread || viewingFriendThread || viewingGroupThread;
        if (viewing) {
          seen.current = latest.message_id;
          setBanner(null);
          return;
        }
        if (seen.current !== latest.message_id) {
          setBanner(latest);
          if (notificationsEnabled()) {
            const note = new Notification(`New message from ${latest.name}`, {
              body: latest.preview,
              tag: latest.message_id,
            });
            note.onclick = () => {
              window.focus();
              router.push(
                me?.viewer.kind === "client"
                  ? latest.group_id
                    ? "/client/messages?tab=group"
                    : latest.friend_id
                      ? `/client/messages?friend=${latest.friend_id}`
                      : "/client/messages"
                  : latest.group_id
                    ? `/coach/messages?group=${latest.group_id}`
                    : `/coach/messages?client=${latest.client_id}`,
              );
              note.close();
            };
          }
        }
        seen.current = latest.message_id;
      } catch {
        // Keep the last badge if a poll fails.
      }
    }

    void poll();
    const timer = window.setInterval(() => void poll(), 12000);
    function onFocus() {
      void poll();
    }
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [me, pathname, router, search]);

  if (!banner) return null;
  const href =
    me?.viewer.kind === "client"
      ? banner.group_id
        ? "/client/messages?tab=group"
        : banner.friend_id
          ? `/client/messages?friend=${banner.friend_id}`
          : "/client/messages"
      : banner.group_id
        ? `/coach/messages?group=${banner.group_id}`
        : `/coach/messages?client=${banner.client_id}`;

  return (
    <button
      className="fixed inset-x-3 top-3 z-50 rounded-2xl bg-charcoal px-4 py-3 text-left text-white shadow-lg"
      type="button"
      onClick={() => {
        setBanner(null);
        router.push(href);
      }}
    >
      <p className="text-sm font-bold">New message from {banner.name}</p>
      <p className="truncate text-sm text-white/80">{banner.preview}</p>
    </button>
  );
}
