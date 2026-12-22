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
};

export async function requireViewer(request: Request): Promise<Viewer | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind !== "person" && identity.kind !== "key") {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  return {
    sub: identity.sub,
    name: identity.name || (identity.kind === "key" ? "Studio access" : "Studio team"),
    email: identity.email,
    simulated: identity.simulated,
    scope: identity.stage === "preview" ? "preview" : "production",
  };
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
