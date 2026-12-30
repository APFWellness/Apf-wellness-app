import { getIdentity } from "../../cursor/identity";

export type Viewer = {
  sub: string;
  name: string;
  email: string;
  simulated: boolean;
  scope: "production" | "preview";
  role?: string;
  kind?: "trainer" | "client";
  clientId?: string;
  identityKind?: "person" | "key";
  appVisibility?: "private" | "team" | "public";
  teamRole?: "admin" | "member" | "service";
  isOwner?: boolean;
};

export async function requireViewer(request: Request): Promise<Viewer | Response> {
  const identity = await getIdentity(request);
  if (identity.verified) {
    if (identity.kind !== "person" && identity.kind !== "key") {
      return Response.json({ error: "unauthorized" }, { status: 401 });
    }
    const appVisibility = identity.appVisibility;
    const teamRole = identity.appVisibility === "team" ? identity.teamRole : undefined;
    return {
      sub: identity.sub,
      name: identity.name || (identity.kind === "key" ? "Studio access" : "Studio team"),
      email: identity.email,
      simulated: identity.simulated,
      scope: identity.stage === "preview" ? "preview" : "production",
      identityKind: identity.kind,
      appVisibility,
      teamRole,
      isOwner: isVerifiedOwner(identity),
    };
  }
  // A public visitor has no Grok Bot identity. Studio data still requires the app session.
  if (identity.reason === "missing_header") {
    return {
      sub: "anonymous",
      name: "",
      email: "",
      simulated: false,
      scope: "production",
      isOwner: false,
    };
  }
  return Response.json({ error: "unauthorized" }, { status: 401 });
}

const BUILTIN_OWNER_EMAILS = ["apfwellnesscenter@gmail.com"];

/** Fail closed unless the verified signed-in email is OWNER_EMAIL or the studio owner address. */
export function isVerifiedOwner(identity: { email?: string }): boolean {
  const signedIn = identity.email?.trim().toLowerCase() ?? "";
  if (!signedIn) return false;
  const allowed = new Set([
    ...BUILTIN_OWNER_EMAILS,
    ...(process.env.OWNER_EMAIL ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  ]);
  return allowed.has(signedIn);
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export function badRequest(message: string): Response {
  return json({ error: message }, 400);
}

export function notFound(message = "Not found"): Response {
  return json({ error: message }, 404);
}
