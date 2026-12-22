"use client";

import { NutritionDiary } from "@/components/nutrition-diary";
import { useSession } from "@/components/session";

export default function NutritionPage() {
  const { me } = useSession();
  if (!me) return <p>Loading diary…</p>;
  const clientId = me.prefs.active_client_id;
  if (!clientId) return <p>Choose a client to open the diary.</p>;
  return <NutritionDiary clientId={clientId} mode="client" />;
}
