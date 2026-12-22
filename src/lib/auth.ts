import { requireIdentity } from "../../cursor/identity";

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
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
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
    isOwner: isVerifiedOwner(identity.kind, appVisibility, teamRole),
  };
}

/** Grok Build identity has no isOwner flag. A private-app person, or a team admin, is the closest verified owner. */
export function isVerifiedOwner(
  kind: "person" | "key",
  appVisibility: "private" | "team" | "public" | undefined,
  teamRole: "admin" | "member" | "service" | undefined,
): boolean {
  if (kind !== "person") return false;
  if (appVisibility === "private") return true;
  return appVisibility === "team" && teamRole === "admin";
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
