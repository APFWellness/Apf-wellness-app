"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { api } from "@/lib/api";
import { studioToday } from "@/lib/dates";
import { useSession } from "@/components/session";
import { notificationsPreferred } from "@/components/notification-toggle";

type TodayCheckIn = {
  client_id: string;
  client_name: string;
  title: string;
};

export function CheckInReminder() {
  const { me } = useSession();
  const pathname = usePathname();
  const [items, setItems] = useState<TodayCheckIn[]>([]);
  const [alertsOn, setAlertsOn] = useState(true);

  useEffect(() => {
    function refresh() {
      setAlertsOn(notificationsPreferred());
    }
    refresh();
    window.addEventListener("apf-notifications-changed", refresh);
    return () => window.removeEventListener("apf-notifications-changed", refresh);
  }, []);

  useEffect(() => {
    if (!me || me.viewer.kind !== "trainer" || pathname.startsWith("/client")) {
      setItems([]);
      return;
    }
    const today = studioToday();
    void api<{ days: { date: string; check_ins: TodayCheckIn[] }[] }>(`/api/check-in-calendar?start=${today}&days=1`)
      .then((payload) => setItems(payload.days[0]?.check_ins ?? []))
      .catch(() => setItems([]));
  }, [me, pathname]);

  if (!alertsOn || !items.length || pathname.startsWith("/coach/check-ins")) return null;
  const names = [...new Set(items.map((item) => item.client_name))];
  return (
    <Link href="/coach/check-ins" className="mx-auto mt-3 block max-w-6xl px-4">
      <div className="rounded-2xl border border-[#c97b7b] bg-[#fbf7f4] px-4 py-3">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9b2c2c]">Check-in reminder</p>
        <p className="font-bold">
          Today, check in with {names.join(", ")}.
        </p>
      </div>
    </Link>
  );
}
