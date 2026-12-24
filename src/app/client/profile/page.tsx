"use client";

import { ClientProfileForm } from "@/components/client-profile";
import { NotificationToggle } from "@/components/notification-toggle";
import { RestSoundPicker } from "@/components/rest-sound-picker";
import { useSession } from "@/components/session";

export default function ClientProfilePage() {
  const { me } = useSession();
  const clientId = me?.prefs.active_client_id;
  if (!me) return <p>Loading profile…</p>;
  if (!clientId) return <p>Choose a client to open the profile.</p>;
  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Client profile</p>
        <h1 className="display text-4xl">Profile</h1>
      </div>
      <NotificationToggle />
      <RestSoundPicker />
      <ClientProfileForm clientId={clientId} />
    </div>
  );
}
