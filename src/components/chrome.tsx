"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Suspense } from "react";
import { useSession } from "./session";
import { MessageAlerts, useUnreadCount } from "./message-alerts";
import { RestAwayBanner } from "./rest-session";
import { CheckInReminder } from "./check-in-reminder";
import { NotificationPermissionPrompt } from "./notification-toggle";

const coachLinks = [
  { href: "/coach", label: "Overview" },
  { href: "/coach/clients", label: "Clients" },
  { href: "/coach/check-ins", label: "Check-ins" },
  { href: "/coach/programs", label: "Programs" },
  { href: "/coach/exercises", label: "Library" },
  { href: "/coach/messages", label: "Messages" },
  { href: "/coach/access", label: "Access" },
  { href: "/store", label: "Store" },
];

const clientLinks = [
  { href: "/client", label: "Today" },
  { href: "/client/workout", label: "Workouts" },
  { href: "/client/schedule", label: "Schedule" },
  { href: "/client/nutrition", label: "Nutrition" },
  { href: "/client/progress", label: "Progress" },
  { href: "/client/profile", label: "Profile" },
  { href: "/client/messages", label: "Chat" },
];

export function Chrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { me, error, signedOut, ready, setView, setClient } = useSession();
  const unread = useUnreadCount();
  const standaloneClient = me?.viewer.kind === "client" || me?.viewer.role === "Client";
  const clientMode = standaloneClient || pathname.startsWith("/client") || (pathname === "/store" && me?.prefs.view_mode === "client");
  const isAdmin = me?.viewer.kind !== "client" && (me?.viewer.role === "Admin" || me?.viewer.role === "Manager");
  const links = clientMode ? clientLinks : coachLinks.filter((link) => link.href !== "/coach/access" || isAdmin);
  const publicAuth = pathname === "/login" || pathname === "/setup";

  useEffect(() => {
    if (signedOut && !publicAuth) router.replace("/login");
    if (standaloneClient && (pathname.startsWith("/coach") || pathname === "/store" || pathname === "/")) {
      router.replace("/client");
    }
  }, [signedOut, standaloneClient, pathname, router, publicAuth]);

  if (publicAuth) return <>{children}</>;
  if (!ready || signedOut || !me) {
    return (
      <div className="min-h-dvh bg-cream text-ink">
        <header className="border-b border-[#2a2a2a] bg-charcoal text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <p className="display text-lg leading-none">APF Wellness</p>
            <a className="tap font-bold text-blush" href="/logout">Sign out</a>
          </div>
        </header>
        {error ? <p className="px-4 py-3 text-sm text-[#9b2c2c]">{error}</p> : null}
        <p className="p-6">{signedOut ? "Opening sign in…" : "Opening the studio…"}</p>
      </div>
    );
  }
  if (standaloneClient && (pathname.startsWith("/coach") || pathname === "/store")) {
    return <p className="p-6">Opening your client view…</p>;
  }

  async function switchView(mode: "coach" | "client") {
    await setView(mode);
    router.push(mode === "coach" ? "/coach" : "/client");
  }

  return (
    <div className="min-h-dvh bg-cream text-ink">
      <header id="app-header" className="sticky top-0 z-30 border-b border-[#2a2a2a] bg-charcoal text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href={clientMode ? "/client" : "/coach"} className="min-w-0">
            <p className="display text-lg leading-none">APF Wellness</p>
            <p className="truncate text-[11px] uppercase tracking-[0.16em] text-blush">
              Women&apos;s strength studio
            </p>
          </Link>
          {!standaloneClient && (
            <div className="ml-auto flex items-center gap-2">
              <div className="flex rounded-full bg-white/10 p-1">
                <button
                  className={`tap rounded-full px-3 text-sm font-bold ${!clientMode ? "bg-blush text-charcoal" : "text-white"}`}
                  onClick={() => void switchView("coach")}
                >
                  Coach
                </button>
                <button
                  className={`tap rounded-full px-3 text-sm font-bold ${clientMode ? "bg-blush text-charcoal" : "text-white"}`}
                  onClick={() => void switchView("client")}
                >
                  Preview as Client
                </button>
              </div>
            </div>
          )}
        </div>
        {me && (
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pb-3 text-sm">
            <p>
              {me.viewer.name} · {me.viewer.role ?? "Trainer"}
            </p>
            <div className="flex items-center gap-3">
              <Link
                href={standaloneClient || me.viewer.kind === "client" ? "/client/account" : "/coach/account"}
                className="tap font-bold text-blush"
              >
                Account
              </Link>
              <a className="tap font-bold text-blush" href="/logout">
                Sign out
              </a>
            </div>
          </div>
        )}
        {clientMode && me && !standaloneClient && (
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 pb-3">
            <label className="text-xs text-white/70" htmlFor="client-pick">
              Preview as
            </label>
            <select
              id="client-pick"
              className="tap min-h-11 flex-1 rounded-full border-0 bg-white px-3 text-sm text-charcoal"
              value={me.prefs.active_client_id ?? ""}
              onChange={(event) => void setClient(event.target.value)}
            >
              {me.clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </div>
        )}
        {!clientMode && (
          <nav className="mx-auto hidden max-w-6xl gap-1 px-4 pb-3 md:flex">
            {links.map((link) => {
              const active = pathname === link.href || (link.href !== "/coach" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`tap rounded-full px-4 py-2 text-sm font-bold ${active ? "bg-white text-charcoal" : "text-white/80"}`}
                >
                  {link.label}
                  {(link.href === "/coach/messages" || link.href === "/client/messages") && unread > 0 ? ` · ${unread}` : ""}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      {error && <p className="px-4 py-3 text-sm text-[#9b2c2c]">{error}</p>}
      <Suspense fallback={null}>
        <MessageAlerts />
      </Suspense>
      <Suspense fallback={null}>
        <RestAwayBanner />
      </Suspense>
      <CheckInReminder />
      <NotificationPermissionPrompt />

      <div className={`mx-auto flex max-w-6xl ${clientMode ? "" : "md:gap-6"}`}>
        {!clientMode && (
          <aside className="sticky top-[73px] hidden h-[calc(100dvh-73px)] w-52 shrink-0 px-4 py-6 md:block">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-muted">Coach desk</p>
            <div className="flex flex-col gap-1">
              {links.map((link) => (
                <Link key={link.href} href={link.href} className="tap rounded-2xl px-3 py-3 font-bold hover:bg-white">
                  {link.label}
                  {link.href === "/coach/messages" && unread > 0 ? ` · ${unread}` : ""}
                </Link>
              ))}
            </div>
          </aside>
        )}
        <main className={`min-w-0 flex-1 px-4 py-5 ${clientMode ? "safe-bottom" : "pb-28 md:pb-8"}`}>
          {children}
        </main>
      </div>

      <nav className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur ${clientMode ? "" : "md:hidden"}`}>
        <div className={`mx-auto grid max-w-6xl px-1 pb-[env(safe-area-inset-bottom)] ${links.length > 6 ? "grid-cols-4" : links.length > 5 ? "grid-cols-3" : "grid-cols-5"}`}>
          {links.map((link) => {
            const active = pathname === link.href || (link.href !== "/client" && link.href !== "/coach" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`tap flex flex-col items-center justify-center py-2 text-[11px] font-bold ${active ? "text-charcoal" : "text-muted"}`}
              >
                <span className={`mb-1 h-1.5 w-1.5 rounded-full ${active ? "bg-blush" : "bg-transparent"}`} />
                {link.label}
                {(link.href === "/coach/messages" || link.href === "/client/messages") && unread > 0 ? (
                  <span className="mt-0.5 rounded-full bg-blush px-1.5 text-[10px] text-charcoal">{unread}</span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
