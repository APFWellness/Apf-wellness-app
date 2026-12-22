import { Suspense } from "react";

export default function ClientDetailLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<p>Loading client…</p>}>{children}</Suspense>;
}
