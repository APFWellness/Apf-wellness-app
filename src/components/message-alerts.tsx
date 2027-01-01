"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { notificationsPreferred } from "@/components/notification-toggle";
import { showDeviceNotification } from "@/lib/device-notification";
import { useSession } from "@/components/session";

type LatestAlert = {
  message_id: string;
  client_id: string;
  friend_id?: string;
  group_id?: string;
  kind?: "friend_request" | "friend_accepted" | "measurements" | "check_in";
  name: string;
  preview: string;
  href?: string;
  alerted?: boolean;
};

type UnreadPayload = {
  unread: number;
  latest: LatestAlert | null;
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

function alertHref(kind: string | undefined, latest: LatestAlert) {
  if (latest.href) return latest.href;
  if (kind === "client") {
    if (latest.kind === "friend_request") return "/client/messages?tab=friends";
    if (latest.kind === "friend_accepted" && latest.friend_id) return `/client/messages?friend=${latest.friend_id}`;
    if (latest.group_id) return "/client/messages?tab=group";
    if (latest.friend_id) return `/client/messages?friend=${latest.friend_id}`;
    return "/client/messages";
  }
  if (latest.group_id) return `/coach/messages?group=${latest.group_id}`;
  return `/coach/messages?client=${latest.client_id}`;
}

function alertTitle(latest: LatestAlert) {
  if (latest.kind === "friend_request") return `${latest.name} sent you a friend request`;
  if (latest.kind === "friend_accepted") return `${latest.name} accepted your friend request`;
  if (latest.kind === "measurements" || latest.kind === "check_in") return latest.preview;
  return `New message from ${latest.name}`;
}

export function MessageAlerts() {
  const { me } = useSession();
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const [banner, setBanner] = useState<LatestAlert | null>(null);
  const seen = useRef<string>("");

  useEffect(() => {
    if (!me || me.signed_out) return;
    let cancelled = false;

    async function markNotice(id: string, action: "alerted" | "seen") {
      await api(`/api/friends/notices/${id}/${action}`, { method: "POST" }).catch(() => undefined);
    }

    async function poll() {
      try {
        const data = await api<UnreadPayload>("/api/messages/unread");
        if (cancelled) return;
        window.dispatchEvent(new CustomEvent("apf-unread", { detail: data.unread }));
        const latest = data.latest;
        if (!notificationsPreferred()) {
          setBanner(null);
          return;
        }
        if (!latest) {
          setBanner(null);
          return;
        }
        const viewingCoachThread = pathname.startsWith("/coach/messages") && !latest.group_id && (search.get("client") || "") === latest.client_id;
        const viewingClientThread = pathname.startsWith("/client/messages") && !latest.friend_id && !latest.group_id && !latest.kind && !search.get("friend") && search.get("tab") !== "group";
        const viewingFriendThread = pathname.startsWith("/client/messages") && Boolean(latest.friend_id) && !latest.kind && search.get("friend") === latest.friend_id;
        const viewingGroupThread =
          Boolean(latest.group_id) &&
          ((pathname.startsWith("/client/messages") && search.get("tab") === "group") ||
            (pathname.startsWith("/coach/messages") && search.get("group") === latest.group_id));
        const viewingFriendRequests =
          latest.kind === "friend_request" && pathname.startsWith("/client/messages") && search.get("tab") === "friends" && !search.get("friend");
        const viewingAcceptedFriend =
          latest.kind === "friend_accepted" &&
          pathname.startsWith("/client/messages") &&
          search.get("friend") === latest.friend_id;
        const viewingNotice =
          (latest.kind === "measurements" || latest.kind === "check_in") &&
          Boolean(latest.href) &&
          `${pathname}${search.toString() ? `?${search.toString()}` : ""}` === latest.href;
        const viewing = viewingCoachThread || viewingClientThread || viewingFriendThread || viewingGroupThread || viewingFriendRequests || viewingAcceptedFriend || viewingNotice;
        if (viewing) {
          seen.current = latest.message_id;
          if (latest.kind === "friend_request" || latest.kind === "friend_accepted") await markNotice(latest.message_id, "seen");
          if (latest.kind === "measurements" || latest.kind === "check_in") {
            await api(`/api/trainer-notices/${latest.message_id}/seen`, { method: "POST" }).catch(() => undefined);
          }
          setBanner(null);
          return;
        }
        if ((latest.kind === "friend_request" || latest.kind === "friend_accepted") && latest.alerted && seen.current !== latest.message_id) {
          seen.current = latest.message_id;
          setBanner(null);
          return;
        }
        if (seen.current !== latest.message_id) {
          setBanner(latest);
          seen.current = latest.message_id;
          if (latest.kind === "friend_request" || latest.kind === "friend_accepted") await markNotice(latest.message_id, "alerted");
          const href = alertHref(me?.viewer.kind, latest);
          void showDeviceNotification(
            alertTitle(latest),
            {
              body: latest.kind ? "Open Chat to respond." : latest.preview,
              tag: latest.message_id,
              data: { url: href },
            },
            () => {
              if (latest.kind === "friend_request" || latest.kind === "friend_accepted") void markNotice(latest.message_id, "seen");
              if (latest.kind === "measurements" || latest.kind === "check_in") {
                void api(`/api/trainer-notices/${latest.message_id}/seen`, { method: "POST" }).catch(() => undefined);
              }
              router.push(href);
            },
          );
        }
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
    window.addEventListener("apf-notifications-changed", onFocus);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      window.removeEventListener("apf-notifications-changed", onFocus);
    };
  }, [me, pathname, router, search]);

  if (!banner) return null;
  const href = alertHref(me?.viewer.kind, banner);

  return (
    <button
      className="fixed inset-x-3 top-3 z-50 rounded-2xl bg-charcoal px-4 py-3 text-left text-white shadow-lg"
      type="button"
      onClick={() => {
        setBanner(null);
        if (banner.kind === "friend_request" || banner.kind === "friend_accepted") {
          void api(`/api/friends/notices/${banner.message_id}/seen`, { method: "POST" }).catch(() => undefined);
        }
        if (banner.kind === "measurements" || banner.kind === "check_in") {
          void api(`/api/trainer-notices/${banner.message_id}/seen`, { method: "POST" }).catch(() => undefined);
        }
        router.push(href);
      }}
    >
      <p className="text-sm font-bold">{alertTitle(banner)}</p>
      <p className="truncate text-sm text-white/80">
        {banner.kind === "measurements" || banner.kind === "check_in"
          ? "Tap to open."
          : banner.kind
            ? "Tap to open Chat."
            : banner.preview}
      </p>
    </button>
  );
}
