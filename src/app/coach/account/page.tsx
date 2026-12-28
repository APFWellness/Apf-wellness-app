"use client";

import { ChangePasswordForm } from "@/components/change-password-form";
import { NotificationToggle } from "@/components/notification-toggle";
import { RestSoundPicker } from "@/components/rest-sound-picker";
import { useSession } from "@/components/session";

export default function CoachAccountPage() {
  const { me } = useSession();
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Trainer account</p>
        <h1 className="display text-4xl">Account</h1>
        <p className="mt-2 text-sm text-muted">{me?.viewer.name}</p>
      </div>
      <NotificationToggle />
      <RestSoundPicker />
      <ChangePasswordForm />
    </div>
  );
}
