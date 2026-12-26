export function isManagerRole(role: string | undefined) {
  return role === "Admin" || role === "Manager";
}

export function roleLabel(role: string | undefined) {
  return isManagerRole(role) ? "Manager" : "Trainer";
}

export function clientCanEditOwnMacros(client: {
  assigned_trainer_id?: unknown;
  can_edit_own_macros?: unknown;
}) {
  return !client.assigned_trainer_id || Boolean(client.can_edit_own_macros);
}

export function trainerCanSeeClient(
  viewer: { kind?: string; role?: string; sub: string },
  client: { assigned_trainer_id?: unknown },
) {
  if (viewer.kind !== "trainer") return true;
  if (isManagerRole(viewer.role)) return true;
  const assigned = client.assigned_trainer_id ? String(client.assigned_trainer_id) : "";
  return !assigned || assigned === viewer.sub;
}

export class ClientAccessDenied extends Error {
  status = 403;
  constructor(message = "You cannot access this client") {
    super(message);
    this.name = "ClientAccessDenied";
  }
}
