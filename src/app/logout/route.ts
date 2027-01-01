import { clearSessionCookie, CLIENT_COOKIE, deleteSession } from "@/lib/trainer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await deleteSession(request).catch(() => undefined);
  const headers = new Headers({
    location: "/login",
    "cache-control": "no-store",
  });
  headers.append("set-cookie", clearSessionCookie());
  headers.append("set-cookie", clearSessionCookie(CLIENT_COOKIE));
  return new Response(null, { status: 303, headers });
}
