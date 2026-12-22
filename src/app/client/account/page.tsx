"use client";

import { ChangePasswordForm } from "@/components/change-password-form";
import { useSession } from "@/components/session";

export default function ClientAccountPage() {
  const { me } = useSession();
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Client account</p>
        <h1 className="display text-4xl">Account</h1>
        <p className="mt-2 text-sm text-muted">{me?.viewer.name}</p>
      </div>
      <ChangePasswordForm />
    </div>
  );
}
