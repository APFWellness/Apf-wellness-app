"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/session";

export default function HomePage() {
  const router = useRouter();
  const { me, error } = useSession();

  useEffect(() => {
    if (!me) return;
    router.replace(me.viewer.kind === "client" || me.prefs.view_mode === "client" ? "/client" : "/coach");
  }, [me, router]);

  return (
    <div className="card space-y-3 p-6">
      <p className="display text-3xl">APF Wellness</p>
      <p className="mt-2 text-muted">{error || "Opening the studio coaching app…"}</p>
      {error ? (
        <a className="btn btn-ghost inline-flex" href="/logout">Sign out</a>
      ) : null}
    </div>
  );
}
