import { randomBytes, randomUUID } from "node:crypto";
import { badRequest, json, notFound, requireViewer, type Viewer } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { addDays, dateOnly, startOfWeek, studioToday, studioWeekday } from "@/lib/dates";
import { searchOpenFoodFacts } from "@/lib/food-search";
import { importFoodFromUrl } from "@/lib/food-import";
import { UnsafeUrlError } from "@/lib/ssrf";
import { CARDIO_ACTIVITIES } from "@/lib/cardio";
import { ClientAccessDenied, clientCanEditOwnMacros, isManagerRole, trainerCanSeeClient } from "@/lib/client-access";
import { habitOccursOn } from "@/lib/habits";
import { checkInInstancesOn, futureCheckInCount, type CheckInException, type CheckInFutureCut, type CheckInSeries } from "@/lib/check-ins";
import { lastTimesForMoves } from "@/lib/lift-history-query";
import { buildWorkoutCelebration, completedWorkoutCount, workoutMilestones } from "@/lib/workout-celebration";
import { normalizeMeal } from "@/lib/meals";
import { macroStatus, normalizeVariance } from "@/lib/macro-variance";
import { clearLoginFailures, loginLocked, recordLoginFailure } from "@/lib/login-limit";
import { sniffMediaType } from "@/lib/media";
import { ensureScope } from "@/lib/scope";
import { normalizeRestTimerSound } from "@/lib/rest-sounds";
import { parseSetPlan, resizeSetPlan, setPlanIsVaried } from "@/lib/set-plan";
import { inferWeightUnit, normalizeLiftWeight } from "@/lib/lift-weight";
import { sendTrainerNoteEmail } from "@/lib/trainer-email";
import {
  activeSession,
  addProgramHabit,
  checkInNoteHistory,
  deleteGoal,
  exerciseHistory,
  liftGuidance,
  listGoals,
  listHabitLibrary,
  listProgramHabits,
  listSubscriptions,
  rememberHabit,
  saveCheckInReview,
  saveGoal,
  saveLiftMax,
  subscribeClient,
} from "@/lib/studio-features";
import { moveNoteKey } from "@/lib/move-notes";
import { getTrainerOverview } from "@/lib/trainer-overview";
import { markTrainerNoticeSeen, notifyTrainersOfClientLog, unseenTrainerNotices } from "@/lib/trainer-notices";
import { ensureTrainerGroups, INACTIVE_ACCOUNT_MESSAGE, syncClientGroupMembership } from "@/lib/group-chat";
import {
  CLIENT_COOKIE,
  clearSessionCookie,
  clientFromRequest,
  createClientSession,
  createSession,
  deleteSession,
  hashPassword,
  hashToken,
  sessionCookie,
  trainerFromRequest,
  verifyPassword,
} from "@/lib/trainer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

const WA_TAX_RATE = 0.09;

export async function GET(request: Request, context: Ctx) {
  return handle(request, context, "GET");
}
export async function POST(request: Request, context: Ctx) {
  return handle(request, context, "POST");
}
export async function PATCH(request: Request, context: Ctx) {
  return handle(request, context, "PATCH");
}
export async function DELETE(request: Request, context: Ctx) {
  return handle(request, context, "DELETE");
}

async function handle(request: Request, context: Ctx, method: string) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  const { path } = await context.params;
  const url = new URL(request.url);
  try {
    await ensureScope(identity.scope);
    if (path[0] === "auth") return await handleAuth(method, path, request, identity);
    const trainer = await trainerFromRequest(request, identity.scope);
    const client = trainer ? null : await clientFromRequest(request, identity.scope);
    if (!trainer && !client && path[0] === "me" && method === "GET") return json({ signed_out: true });
    if (!trainer && !client) return json({ error: "Sign in required" }, 401);
    const viewer: Viewer = trainer
      ? {
          sub: trainer.id,
          name: trainer.name,
          email: trainer.email,
          simulated: identity.simulated,
          scope: identity.scope,
          role: trainer.role,
          kind: "trainer",
        }
      : {
          sub: client!.id,
          name: client!.name,
          email: client!.email,
          simulated: identity.simulated,
          scope: identity.scope,
          role: "Client",
          kind: "client",
          clientId: client!.client_id,
        };
    return await route(method, path, url, request, viewer);
  } catch (error) {
    if (error instanceof ClientAccessDenied) return json({ error: error.message }, 403);
    console.error(error);
    return json({ error: "Something went wrong" }, 500);
  }
}

function authResponse(body: Record<string, unknown>, cookies: string[], status = 200) {
  const headers = new Headers({ "content-type": "application/json", "cache-control": "no-store" });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

const OWNER_ADMIN_EMAIL = "fitbodybyamy@gmail.com";
const TIMING_PAD_HASH = hashPassword("timing-pad-not-a-real-password");

function padAuthTiming(password: string) {
  verifyPassword(password || "timing-pad", TIMING_PAD_HASH);
}

async function handleAuth(method: string, path: string[], request: Request, identity: Viewer) {
  const scope = identity.scope;
  const action = path[1];
  if (action === "logout" && method === "POST") {
    await deleteSession(request);
    return authResponse({ ok: true }, [clearSessionCookie(), clearSessionCookie(CLIENT_COOKIE)]);
  }
  if (action === "bootstrap" && method === "GET") {
    return json(await ownerBootstrapStatus(identity));
  }
  if (action === "setup-token") {
    return handleSetupToken(method, request, scope);
  }
  if (action === "change-password" && method === "POST") {
    return changeOwnPassword(request, scope);
  }
  const body = await readJson(request);
  const email = str(body.email).trim().toLowerCase();
  const role = str(body.role, "trainer") === "client" ? "client" : "trainer";
  if (!email) return badRequest("Email is required");

  if (role === "client") {
    const account = await sqlOne<{ id: string; name: string; email: string; password_hash: string | null }>(
      "select id, name, email, password_hash from client_accounts where scope = $1 and lower(email) = $2",
      [scope, email],
    );
    if (action === "lookup" && method === "POST") {
      if (await loginLocked(scope, "client", email)) {
        return json({ error: "Too many sign-in attempts. Try again in 15 minutes." }, 429);
      }
      padAuthTiming(account?.password_hash ?? "");
      return json({ needs_setup: false });
    }
    const password = str(body.password);
    if (password.length < 8) return badRequest("Use at least 8 characters");
    if (action === "setup" && method === "POST") {
      return json({ error: "Ask Amy for a one-time setup link to create this password" }, 403);
    }
    if (action === "login" && method === "POST") {
      if (await loginLocked(scope, "client", email)) {
        return json({ error: "Too many sign-in attempts. Try again in 15 minutes." }, 429);
      }
      if (!account?.password_hash) padAuthTiming(password);
      if (!account?.password_hash || !verifyPassword(password, account.password_hash)) {
        await recordLoginFailure(scope, "client", email);
        return json({ error: "Email or password is incorrect" }, 401);
      }
      const clientStatus = await sqlOne<{ status: string }>(
        "select c.status from clients c join client_accounts a on a.client_id = c.id where a.id = $1",
        [account.id],
      );
      if (clientStatus?.status === "inactive") return json({ error: INACTIVE_ACCOUNT_MESSAGE }, 403);
      await clearLoginFailures(scope, "client", email);
    } else {
      return notFound();
    }
    if (!account) return json({ error: "Email or password is incorrect" }, 401);
    const token = await createClientSession(account.id);
    await deleteSession(request);
    return authResponse({ ok: true, name: account.name, role: "Client" }, [
      sessionCookie(token, 60 * 60 * 24 * 14, CLIENT_COOKIE),
      clearSessionCookie(),
    ]);
  }

  const trainer = await sqlOne<{ id: string; name: string; email: string; role: string; password_hash: string | null }>(
    "select id, name, email, role, password_hash from trainer_accounts where scope = $1 and lower(email) = $2",
    [scope, email],
  );
  if (action === "lookup" && method === "POST") {
    if (await loginLocked(scope, "trainer", email)) {
      return json({ error: "Too many sign-in attempts. Try again in 15 minutes." }, 429);
    }
    padAuthTiming(trainer?.password_hash ?? "");
    return json({ needs_setup: false });
  }
  const password = str(body.password);
  if (password.length < 8) return badRequest("Use at least 8 characters");
  if (action === "setup" && method === "POST") {
    const bootstrap = await ownerBootstrapStatus(identity);
    if (!trainer || !bootstrap.available || email !== OWNER_ADMIN_EMAIL || trainer.email.toLowerCase() !== OWNER_ADMIN_EMAIL) {
      return json({ error: "Ask Amy for a one-time setup link to create this password" }, 403);
    }
    await sql("update trainer_accounts set password_hash = $1 where id = $2 and password_hash is null", [
      hashPassword(password),
      trainer.id,
    ]);
  } else if (action === "login" && method === "POST") {
    if (await loginLocked(scope, "trainer", email)) {
      return json({ error: "Too many sign-in attempts. Try again in 15 minutes." }, 429);
    }
    if (!trainer?.password_hash) padAuthTiming(password);
    if (!trainer?.password_hash || !verifyPassword(password, trainer.password_hash)) {
      await recordLoginFailure(scope, "trainer", email);
      return json({ error: "Email or password is incorrect" }, 401);
    }
    await clearLoginFailures(scope, "trainer", email);
  } else {
    return notFound();
  }
  if (!trainer) return json({ error: "Email or password is incorrect" }, 401);
  const token = await createSession(trainer.id);
  await deleteSession(request);
  return authResponse({ ok: true, name: trainer.name, role: trainer.role }, [
    sessionCookie(token, 60 * 60 * 24 * 14),
    clearSessionCookie(CLIENT_COOKIE),
  ]);
}

async function changeOwnPassword(request: Request, scope: string) {
  const trainer = await trainerFromRequest(request, scope);
  const client = trainer ? null : await clientFromRequest(request, scope);
  if (!trainer && !client) return json({ error: "Sign in required" }, 401);
  const body = await readJson(request);
  const currentPassword = str(body.current_password);
  const nextPassword = str(body.new_password);
  if (nextPassword.length < 8) return badRequest("Use at least 8 characters");
  if (trainer) {
    const row = await sqlOne<{ password_hash: string | null }>(
      "select password_hash from trainer_accounts where id = $1 and scope = $2",
      [trainer.id, scope],
    );
    if (!row?.password_hash || !verifyPassword(currentPassword, row.password_hash)) {
      return json({ error: "Current password is incorrect" }, 401);
    }
    await sql("update trainer_accounts set password_hash = $1 where id = $2", [hashPassword(nextPassword), trainer.id]);
    return json({ ok: true });
  }
  const row = await sqlOne<{ password_hash: string | null }>(
    "select password_hash from client_accounts where id = $1 and scope = $2",
    [client!.id, scope],
  );
  if (!row?.password_hash || !verifyPassword(currentPassword, row.password_hash)) {
    return json({ error: "Current password is incorrect" }, 401);
  }
  await sql("update client_accounts set password_hash = $1 where id = $2", [hashPassword(nextPassword), client!.id]);
  return json({ ok: true });
}

async function ownerBootstrapStatus(identity: Viewer) {
  const adminReady = await sqlOne<{ id: string }>(
    "select id from trainer_accounts where scope = $1 and role = 'Admin' and password_hash is not null limit 1",
    [identity.scope],
  );
  const amy = await sqlOne<{ id: string; name: string; email: string; password_hash: string | null }>(
    "select id, name, email, password_hash from trainer_accounts where scope = $1 and lower(email) = $2",
    [identity.scope, OWNER_ADMIN_EMAIL],
  );
  const available = Boolean(identity.isOwner && amy && !amy.password_hash && !adminReady);
  if (!available) return { available: false };
  return {
    owner: true,
    available: true,
    name: amy?.name ?? "Amy Brantner",
    email: OWNER_ADMIN_EMAIL,
    role: "Admin",
  };
}

async function handleSetupToken(method: string, request: Request, scope: string) {
  const url = new URL(request.url);
  const body = method === "GET" ? {} : await readJson(request);
  const token = str(body.token) || url.searchParams.get("token") || "";
  if (!token) return badRequest("Setup link is missing");
  const row = await sqlOne<{
    id: string;
    account_type: "trainer" | "client";
    account_id: string;
    used_at: string | null;
    expires_at: string;
  }>(
    `select id, account_type, account_id, used_at, expires_at
     from password_setup_tokens
     where token_hash = $1 and scope = $2`,
    [hashToken(token), scope],
  );
  if (!row || row.used_at || new Date(row.expires_at).getTime() <= Date.now()) {
    return json({ error: "This setup link is invalid or has expired" }, 400);
  }
  const account =
    row.account_type === "trainer"
      ? await sqlOne<{ id: string; name: string; role: string }>(
          "select id, name, role from trainer_accounts where id = $1 and scope = $2",
          [row.account_id, scope],
        )
      : await sqlOne<{ id: string; name: string; role: string }>(
          "select id, name, 'Client' as role from client_accounts where id = $1 and scope = $2",
          [row.account_id, scope],
        );
  if (!account) return json({ error: "This setup link is invalid or has expired" }, 400);
  if (row.account_type === "client") {
    const client = await sqlOne<{ status: string }>(
      "select c.status from clients c join client_accounts a on a.client_id = c.id where a.id = $1",
      [account.id],
    );
    if (client?.status === "inactive") return json({ error: INACTIVE_ACCOUNT_MESSAGE }, 403);
  }
  if (method === "GET") {
    return json({ name: account.name, role: account.role, account_type: row.account_type });
  }
  if (method !== "POST") return notFound();
  const password = str(body.password);
  if (password.length < 8) return badRequest("Use at least 8 characters");
  const claimed = await sqlOne<{ id: string }>(
    `update password_setup_tokens
     set used_at = now()
     where id = $1 and used_at is null and expires_at > now()
     returning id`,
    [row.id],
  );
  if (!claimed) return json({ error: "This setup link is invalid or has expired" }, 400);
  if (row.account_type === "trainer") {
    await sql("update trainer_accounts set password_hash = $1 where id = $2", [hashPassword(password), account.id]);
    await sql("delete from trainer_sessions where trainer_id = $1", [account.id]);
    const session = await createSession(account.id);
    await deleteSession(request);
    return authResponse({ ok: true, name: account.name, role: account.role }, [
      sessionCookie(session, 60 * 60 * 24 * 14),
      clearSessionCookie(CLIENT_COOKIE),
    ]);
  }
  await sql("update client_accounts set password_hash = $1 where id = $2", [hashPassword(password), account.id]);
  await sql("delete from client_sessions where client_account_id = $1", [account.id]);
  const session = await createClientSession(account.id);
  await deleteSession(request);
  return authResponse({ ok: true, name: account.name, role: "Client" }, [
    sessionCookie(session, 60 * 60 * 24 * 14, CLIENT_COOKIE),
    clearSessionCookie(),
  ]);
}

function requireAdmin(viewer: Viewer): Response | null {
  if (viewer.kind === "trainer" && isManagerRole(viewer.role)) return null;
  return json({ error: "Manager access required" }, 403);
}

function storedRole(value: unknown) {
  const role = str(value);
  if (role === "Manager" || role === "Admin") return "Manager";
  if (role === "Trainer") return "Trainer";
  return "";
}

async function managerCount(scope: string) {
  const row = await sqlOne<{ n: string }>(
    `select count(*)::text as n from trainer_accounts
     where scope = $1 and role in ('Admin', 'Manager')`,
    [scope],
  );
  return Number(row?.n ?? 0);
}

async function setTrainerRole(viewer: Viewer, body: Record<string, unknown>) {
  if (viewer.kind !== "trainer" || !isManagerRole(viewer.role)) {
    return json({ error: "Only managers can change a team member's role" }, 403);
  }
  const accountId = str(body.account_id);
  const nextRole = storedRole(body.role);
  if (!accountId || !nextRole) return badRequest("Choose Manager or Trainer");
  const account = await sqlOne<{ id: string; role: string }>(
    "select id, role from trainer_accounts where id = $1 and scope = $2",
    [accountId, viewer.scope],
  );
  if (!account) return notFound("Account not found");
  if (isManagerRole(account.role) && nextRole === "Trainer") {
    if (account.id === viewer.sub) {
      return json({ error: "You cannot change your own role from Manager to Trainer" }, 403);
    }
    if ((await managerCount(viewer.scope)) <= 1) {
      return badRequest("Keep at least one Manager on the team");
    }
  }
  await sql("update trainer_accounts set role = $1 where id = $2 and scope = $3", [
    nextRole,
    account.id,
    viewer.scope,
  ]);
  return json({ ok: true, role: nextRole });
}

async function addTeamMember(viewer: Viewer, body: Record<string, unknown>) {
  if (viewer.kind !== "trainer" || !isManagerRole(viewer.role)) {
    return json({ error: "Only managers can add a team member" }, 403);
  }
  const name = str(body.name);
  const email = str(body.email).toLowerCase();
  const role = storedRole(body.role) || "Trainer";
  if (!name || !email) return badRequest("Name and email are required");
  const existing = await sqlOne<{ id: string }>(
    "select id from trainer_accounts where scope = $1 and lower(email) = $2",
    [viewer.scope, email],
  );
  if (existing) return badRequest("That email already belongs to a team member");
  const id = randomUUID();
  await sql(
    `insert into trainer_accounts (id, scope, name, email, role, password_hash)
     values ($1,$2,$3,$4,$5,null)`,
    [id, viewer.scope, name, email, role],
  );
  const coach = await sqlOne<{ id: string }>(
    "select id from coaches where scope = $1 and (lower(coalesce(email, '')) = $2 or name = $3)",
    [viewer.scope, email, name],
  );
  if (!coach) {
    await sql(
      "insert into coaches (id, scope, name, email, title, bio) values ($1,$2,$3,$4,$5,'')",
      [randomUUID(), viewer.scope, name, email, role],
    );
  }
  await ensureTrainerGroups(viewer.scope);
  return json({ ok: true, id, role });
}

async function listAccess(viewer: Viewer) {
  const denied = requireAdmin(viewer);
  if (denied) return denied;
  const trainers = await sql<{ id: string; name: string; email: string; role: string; password_set: boolean }>(
    `select id, name, email, role, (password_hash is not null) as password_set
     from trainer_accounts where scope = $1 order by name`,
    [viewer.scope],
  );
  const clients = await sql<{ id: string; name: string; email: string; password_set: boolean; client_id: string; assigned_trainer_id: string | null }>(
    `select a.id, a.name, coalesce(a.email, '') as email, (a.password_hash is not null) as password_set,
            a.client_id, c.assigned_trainer_id, c.status
     from client_accounts a
     join clients c on c.id = a.client_id
     where a.scope = $1 order by a.name`,
    [viewer.scope],
  );
  return json({ trainers, clients });
}

async function createSetupLink(viewer: Viewer, body: Record<string, unknown>) {
  const denied = requireAdmin(viewer);
  if (denied) return denied;
  const accountType = str(body.account_type) === "client" ? "client" : "trainer";
  const accountId = str(body.account_id);
  const account =
    accountType === "trainer"
      ? await sqlOne<{ id: string; name: string }>(
          "select id, name from trainer_accounts where id = $1 and scope = $2",
          [accountId, viewer.scope],
        )
      : await sqlOne<{ id: string; name: string }>(
          "select id, name from client_accounts where id = $1 and scope = $2",
          [accountId, viewer.scope],
        );
  if (!account) return notFound("Account not found");
  if (accountType === "client") {
    const client = await sqlOne<{ status: string }>(
      "select c.status from clients c join client_accounts a on a.client_id = c.id where a.id = $1",
      [account.id],
    );
    if (client?.status === "inactive") return json({ error: INACTIVE_ACCOUNT_MESSAGE }, 403);
  }
  await sql(
    `update password_setup_tokens set used_at = now()
     where scope = $1 and account_type = $2 and account_id = $3 and used_at is null`,
    [viewer.scope, accountType, account.id],
  );
  const token = randomBytes(32).toString("hex");
  await sql(
    `insert into password_setup_tokens (id, token_hash, account_type, account_id, scope, expires_at)
     values ($1,$2,$3,$4,$5, now() + interval '7 days')`,
    [randomUUID(), hashToken(token), accountType, account.id, viewer.scope],
  );
  return json({ path: `/setup?token=${token}`, name: account.name, expires_in_days: 7 });
}

async function createClientInvite(viewer: Viewer, clientId: string) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  if (String(client.status ?? "active") === "inactive") return json({ error: INACTIVE_ACCOUNT_MESSAGE }, 403);
  const account = await sqlOne<{ id: string; name: string; email: string }>(
    "select id, name, coalesce(email, '') as email from client_accounts where client_id = $1 and scope = $2",
    [clientId, viewer.scope],
  );
  if (!account) return badRequest("This client does not have a login yet");
  await sql(
    `update password_setup_tokens set used_at = now()
     where scope = $1 and account_type = 'client' and account_id = $2 and used_at is null`,
    [viewer.scope, account.id],
  );
  const token = randomBytes(32).toString("hex");
  await sql(
    `insert into password_setup_tokens (id, token_hash, account_type, account_id, scope, expires_at)
     values ($1,$2,'client',$3,$4, now() + interval '7 days')`,
    [randomUUID(), hashToken(token), account.id, viewer.scope],
  );
  return json({
    name: account.name || String(client.name ?? ""),
    email: account.email || String(client.email ?? ""),
    path: `/setup?token=${token}`,
    expires_in_days: 7,
  });
}

async function setAccountPassword(viewer: Viewer, body: Record<string, unknown>) {
  const denied = requireAdmin(viewer);
  if (denied) return denied;
  const accountType = str(body.account_type) === "client" ? "client" : "trainer";
  const accountId = str(body.account_id);
  const password = str(body.password);
  if (password.length < 8) return badRequest("Use at least 8 characters");
  if (accountType === "trainer") {
    const account = await sqlOne<{ id: string }>(
      "select id from trainer_accounts where id = $1 and scope = $2",
      [accountId, viewer.scope],
    );
    if (!account) return notFound("Account not found");
    await sql("update trainer_accounts set password_hash = $1 where id = $2", [hashPassword(password), account.id]);
    await sql("delete from trainer_sessions where trainer_id = $1", [account.id]);
  } else {
    const account = await sqlOne<{ id: string }>(
      "select id from client_accounts where id = $1 and scope = $2",
      [accountId, viewer.scope],
    );
    if (!account) return notFound("Account not found");
    await sql("update client_accounts set password_hash = $1 where id = $2", [hashPassword(password), account.id]);
    await sql("delete from client_sessions where client_account_id = $1", [account.id]);
  }
  return json({ ok: true });
}

function clientAllowed(method: string, path: string[]): boolean {
  const [a, b] = path;
  if (a === "me" && method === "GET") return true;
  if (a === "prefs" && method === "POST") return true;
  if (a === "today" && method === "GET") return true;
  if (a === "client-workouts" && (method === "GET" || method === "POST" || method === "DELETE")) return true;
  if (a === "goals" && (method === "GET" || method === "POST" || method === "PATCH" || method === "DELETE")) return true;
  if (a === "exercise-history" && method === "GET") return true;
  if (a === "lift-maxes" && (method === "GET" || method === "POST")) return true;
  if (a === "subscriptions" && method === "GET") return true;
  if (a === "habit-library" && method === "GET") return true;
  if (a === "workout-preview" && (method === "GET" || method === "POST")) return true;
  if (a === "move-notes" && (method === "GET" || method === "POST")) return true;
  if (a === "schedule" && (method === "GET" || method === "POST")) return true;
  if (a === "cardio" && (method === "GET" || method === "POST" || method === "PATCH" || method === "DELETE")) return true;
  if (a === "habits" && (method === "GET" || method === "POST")) return true;
  if (a === "check-ins" && (method === "GET" || method === "POST" || method === "PATCH" || method === "DELETE")) return true;
  if (a === "check-in-submissions" && (method === "GET" || method === "POST")) return true;
  if (a === "sessions") return true;
  if (a === "workout-milestones" && method === "GET") return true;
  if (a === "exercises" && method === "GET") return true;
  if (a === "exercise-substitutes" && method === "GET") return true;
  if (a === "nutrition") return true;
  if (a === "foods") return true;
  if (a === "profile" && (method === "GET" || method === "PATCH")) return true;
  if (a === "food-library" && method === "GET") return true;
  if (a === "food-search" && method === "GET") return true;
  if (a === "day-targets" && !b && (method === "GET" || method === "POST")) return true;
  if (a === "macro-requests" && method === "GET") return true;
  if (a === "macro-requests" && !b && method === "POST") return true;
  if (a === "macro-goal-history" && method === "GET") return true;
  if (a === "water") return true;
  if (a === "nutrition-notes" && method === "GET") return true;
  if (a === "stats") return true;
  if (a === "custom-measurements" && (method === "GET" || method === "POST")) return true;
  if (a === "photos") return true;
  if (a === "messages") return true;
  if (a === "friends") return true;
  if (a === "group-threads") return true;
  if (a === "media" && method === "POST") return true;
  return false;
}

async function route(
  method: string,
  path: string[],
  url: URL,
  request: Request,
  viewer: Viewer,
) {
  const [a, b, c, d] = path;
  const body = method === "GET" || method === "DELETE" || (a === "media" && method === "POST")
    ? {}
    : await readJson(request);
  if (viewer.kind === "client" && !clientAllowed(method, path)) {
    return json({ error: "Coach access required" }, 403);
  }

  if (a === "me" && method === "GET") return getMe(viewer);
  if (a === "access" && !b && method === "GET") return listAccess(viewer);
  if (a === "access" && b === "setup-link" && method === "POST") return createSetupLink(viewer, body);
  if (a === "access" && b === "password" && method === "POST") return setAccountPassword(viewer, body);
  if (a === "access" && b === "role" && method === "POST") return setTrainerRole(viewer, body);
  if (a === "access" && b === "trainer" && method === "POST") return addTeamMember(viewer, body);
  if (a === "prefs" && method === "POST") return savePrefs(viewer, body);
  if (a === "dashboard" && method === "GET") return getDashboard(viewer, url);
  if (a === "overview" && method === "GET") return getTrainerOverview(viewer, url);
  if (a === "trainers" && method === "GET") return listTrainers(viewer);
  if (a === "coaches" && method === "GET") {
    return json(await sql("select * from coaches where scope = $1 order by name", [viewer.scope]));
  }

  if (a === "clients" && !b && method === "GET") return listClients(viewer);
  if (a === "clients" && !b && method === "POST") return createClient(viewer, body);
  if (a === "clients" && b && !c && method === "GET") return getClient(viewer, b);
  if (a === "clients" && b && !c && method === "PATCH") return updateClient(viewer, b, body);
  if (a === "clients" && b && c === "invite" && method === "POST") return createClientInvite(viewer, b);
  if (a === "clients" && b && c === "deactivate" && method === "POST") return setClientActive(viewer, b, false);
  if (a === "clients" && b && c === "reactivate" && method === "POST") return setClientActive(viewer, b, true);

  if (a === "programs" && !b && method === "GET") return listPrograms(viewer, url);
  if (a === "programs" && !b && method === "POST") return createProgram(viewer, body);
  if (a === "programs" && b && !c && method === "GET") return getProgram(viewer, b);
  if (a === "programs" && b && !c && method === "PATCH") return updateProgram(viewer, b, body);
  if (a === "programs" && b && !c && method === "DELETE") return deleteProgram(viewer, b);
  if (a === "programs" && b && c === "assign" && method === "POST") return assignProgram(viewer, b, body);
  if (a === "programs" && b && c === "subscribe" && method === "POST") return subscribeClient(viewer, b, body);
  if (a === "programs" && b && c === "habits" && method === "GET") return listProgramHabits(viewer, b);
  if (a === "programs" && b && c === "habits" && method === "POST") return addProgramHabit(viewer, b, body);
  if (a === "goals" && !b && method === "GET") return listGoals(viewer, url);
  if (a === "goals" && !b && method === "POST") return saveGoal(viewer, body);
  if (a === "goals" && b && method === "PATCH") return saveGoal(viewer, body, b);
  if (a === "goals" && b && method === "DELETE") return deleteGoal(viewer, b);
  if (a === "exercise-history" && method === "GET") return exerciseHistory(viewer, url);
  if (a === "lift-maxes" && method === "GET") return liftGuidance(viewer, url);
  if (a === "lift-maxes" && method === "POST") return saveLiftMax(viewer, body);
  if (a === "subscriptions" && method === "GET") return listSubscriptions(viewer, url);
  if (a === "habit-library" && method === "GET") return listHabitLibrary(viewer);
  if (a === "check-in-reviews" && method === "POST") return saveCheckInReview(viewer, body);
  if (a === "check-in-notes" && method === "GET") return checkInNoteHistory(viewer, url);
  if (a === "programs" && b && c === "workouts" && method === "POST") return createWorkout(viewer, b, body);
  if (a === "programs" && b && c === "phases" && method === "POST") return addPhase(viewer, b, body);
  if (a === "programs" && b && c === "phase-days" && method === "POST") return updatePhaseDays(viewer, b, body);
  if (a === "client-workouts" && !b && method === "GET") return getClientWorkouts(viewer, url);
  if (a === "client-workouts" && b === "recent" && method === "GET") return recentClientExercises(viewer, url);
  if (a === "client-workouts" && !b && method === "POST") return saveClientWorkout(viewer, body);
  if (a === "client-workouts" && b && method === "DELETE") return deleteClientWorkout(viewer, b);
  if (a === "workout-preview" && !b && method === "GET") return getWorkoutPreview(viewer, url);
  if (a === "workout-preview" && b === "substitute" && method === "POST") return substitutePreviewExercise(viewer, body);
  if (a === "workout-preview" && b === "revert" && method === "POST") return revertPreviewExercise(viewer, body);
  if (a === "move-notes" && !b && method === "GET") return listMoveNotes(viewer, url);
  if (a === "move-notes" && !b && method === "POST") return saveMoveNote(viewer, body);
  if (a === "schedule" && !b && method === "GET") return getSchedule(viewer, url);
  if (a === "schedule" && b === "move" && method === "POST") return moveScheduledWorkout(viewer, body);
  if (a === "schedule" && b === "remove" && method === "POST") return removeScheduledItem(viewer, body);
  if (a === "cardio" && !b && method === "POST") return addCardio(viewer, body);
  if (a === "cardio" && b && method === "PATCH") return updateCardio(viewer, b, body);
  if (a === "cardio" && b && method === "DELETE") return deleteCardio(viewer, b);

  if (a === "workouts" && b && !c && method === "PATCH") return updateWorkout(viewer, b, body);
  if (a === "workouts" && b && !c && method === "DELETE") return deleteWorkout(viewer, b);
  if (a === "workouts" && b && c === "exercises" && method === "POST") return addWorkoutExercise(viewer, b, body);
  if (a === "workouts" && b && c === "group" && method === "POST") return groupWorkoutExercises(viewer, b, body);
  if (a === "workouts" && b && c === "ungroup" && method === "POST") return ungroupWorkoutExercises(viewer, b, body);
  if (a === "workouts" && b && c === "progression" && method === "GET") return getProgression(viewer, b);

  if (a === "workout-exercises" && b && method === "PATCH") return updateWorkoutExercise(viewer, b, body);
  if (a === "workout-exercises" && b && method === "DELETE") return deleteWorkoutExercise(viewer, b);

  if (a === "exercises" && !b && method === "GET") return listExercises(viewer, url);
  if (a === "exercise-substitutes" && !b && method === "GET") return listRecentSubstitutes(viewer, url);
  if (a === "exercises" && !b && method === "POST") return createExercise(viewer, body);
  if (a === "exercises" && b && method === "PATCH") return updateExercise(viewer, b, body);
  if (a === "exercises" && b && method === "DELETE") return deleteExercise(viewer, b);

  if (a === "today" && method === "GET") return getToday(viewer, url);
  if (a === "habits" && b === "toggle" && method === "POST") return toggleHabit(viewer, body);
  if (a === "habits" && !b && method === "GET") return listHabits(viewer, url);
  if (a === "habits" && !b && method === "POST") return addHabit(viewer, body);
  if (a === "check-ins" && !b && method === "GET") return listCheckIns(viewer, url);
  if (a === "check-in-calendar" && !b && method === "GET") return listTrainerCheckInCalendar(viewer, url);
  if (a === "check-ins" && !b && method === "POST") return createCheckInSeries(viewer, body);
  if (a === "check-ins" && b && c === "instance" && method === "POST") return updateCheckInInstance(viewer, b, body);
  if (a === "check-ins" && b && !c && method === "PATCH") return updateCheckInSeries(viewer, b, body);
  if (a === "check-ins" && b && !c && method === "DELETE") return deleteCheckInSeries(viewer, b);
  if (a === "check-in-submissions" && !b && method === "GET") return listCheckInSubmissions(viewer, url);
  if (a === "check-in-submissions" && !b && method === "POST") return submitCheckIn(viewer, body);

  if (a === "sessions" && !b && method === "GET") return listSessions(viewer, url);
  if (a === "sessions" && !b && method === "POST") return startSession(viewer, body);
  if (a === "sessions" && b && !c && method === "GET") return getSession(viewer, b);
  if (a === "sessions" && b && !c && method === "PATCH") return updateSession(viewer, b, body);
  if (a === "sessions" && b && !c && method === "DELETE") return discardSession(viewer, b);
  if (a === "sessions" && b && c === "sets" && method === "POST") return logSet(viewer, b, body);
  if (a === "sessions" && b && c === "complete" && method === "POST") return completeSession(viewer, b);
  if (a === "workout-milestones" && method === "GET") return getWorkoutMilestones(viewer, url);
  if (a === "sessions" && b && c === "substitute" && method === "POST") return substituteSessionExercise(viewer, b, body);
  if (a === "sessions" && b && c === "revert-substitute" && method === "POST") return revertSessionExercise(viewer, b, body);

  if (a === "nutrition" && b === "foods" && c === "import-url" && method === "POST") return importNutritionFoodUrl(viewer, body);
  if (a === "profile" && !b && method === "GET") return getProfile(viewer, url);
  if (a === "profile" && !b && method === "PATCH") return updateProfile(viewer, body);
  if (a === "nutrition" && !b && method === "GET") return getNutrition(viewer, url);
  if (a === "nutrition" && b === "trends" && method === "GET") return getNutritionTrends(viewer, url);
  if (a === "nutrition" && !b && method === "POST") return addNutrition(viewer, body);
  if (a === "nutrition" && b === "batch" && method === "POST") return addNutritionBatch(viewer, body);
  if (a === "nutrition" && b === "copy-day" && method === "POST") return copyNutritionDay(viewer, body);
  if (a === "nutrition" && b === "copy-meal" && method === "POST") return copyNutritionMeal(viewer, body);
  if (a === "nutrition" && b && method === "PATCH") return updateNutrition(viewer, b, body);
  if (a === "nutrition" && b && method === "DELETE") return deleteNutrition(viewer, b);
  if (a === "foods" && !b && method === "GET") return listFoods(viewer, url);
  if (a === "foods" && !b && method === "POST") return saveFood(viewer, body);
  if (a === "food-library" && method === "GET") return searchFoodLibrary(viewer, url);
  if (a === "food-search" && method === "GET") return searchExternalFoods(url);
  if (a === "day-targets" && !b && method === "GET") return getDayTargets(viewer, url);
  if (a === "day-targets" && !b && method === "POST") return saveDayTargets(viewer, body);
  if (a === "macro-requests" && !b && method === "GET") return listMacroRequests(viewer, url);
  if (a === "macro-requests" && !b && method === "POST") return createMacroRequest(viewer, body);
  if (a === "macro-requests" && b && c === "approve" && method === "POST") return resolveMacroRequest(viewer, b, body, "approved");
  if (a === "macro-requests" && b && c === "decline" && method === "POST") return resolveMacroRequest(viewer, b, body, "declined");
  if (a === "day-targets" && b === "copy" && method === "POST") return copyDayTargets(viewer, body);
  if (a === "day-targets" && b === "preset" && method === "POST") return presetDayTargets(viewer, body);
  if (a === "macro-goal-history" && method === "GET") return listMacroGoalHistory(viewer, url);
  if (a === "water" && method === "GET") return getWater(viewer, url);
  if (a === "water" && method === "POST") return setWater(viewer, body);
  if (a === "nutrition-notes" && method === "GET") return getNutritionNotes(viewer, url);
  if (a === "nutrition-notes" && method === "POST") return saveNutritionNotes(viewer, body);

  if (a === "stats" && !b && method === "GET") return getStats(viewer, url);
  if (a === "stats" && !b && method === "POST") return addStat(viewer, body);
  if (a === "trainer-measurements" && !b && method === "GET") return listTrainerMeasurements(viewer, url);
  if (a === "trainer-measurements" && !b && method === "POST") return saveTrainerMeasurement(viewer, body);
  if (a === "trainer-measurements" && b && method === "PATCH") return saveTrainerMeasurement(viewer, body, b);
  if (a === "trainer-measurements" && b && method === "DELETE") return deleteTrainerMeasurement(viewer, b);
  if (a === "custom-measurements" && !b && method === "GET") return listCustomMeasurements(viewer, url);
  if (a === "custom-measurements" && !b && method === "POST") return addCustomMeasurement(viewer, body);
  if (a === "photos" && !b && method === "GET") return getPhotos(viewer, url);
  if (a === "photos" && !b && method === "POST") return addPhoto(viewer, body);

  if (a === "messages" && b === "unread" && method === "GET") return getUnreadMessages(viewer);
  if (a === "trainer-notices" && b && c === "seen" && method === "POST") return markTrainerNotice(viewer, b);
  if (a === "messages" && b === "threads" && d === "read" && method === "POST") return markThreadRead(viewer, c);
  if (a === "messages" && !b && method === "GET") return getMessages(viewer, url);
  if (a === "messages" && !b && method === "POST") return sendMessage(viewer, body);
  if (a === "friends" && !b && method === "GET") return listFriends(viewer);
  if (a === "friends" && b === "search" && method === "GET") return searchFriendClients(viewer, url);
  if (a === "friends" && b === "requests" && !c && method === "POST") return sendFriendRequest(viewer, body);
  if (a === "friends" && b === "requests" && c && d === "accept" && method === "POST") return respondFriendRequest(viewer, c, "accept");
  if (a === "friends" && b === "requests" && c && d === "decline" && method === "POST") return respondFriendRequest(viewer, c, "decline");
  if (a === "friends" && b === "requests" && c && !d && method === "DELETE") return cancelFriendRequest(viewer, c);
  if (a === "friends" && b && c === "messages" && method === "GET") return getFriendMessages(viewer, b);
  if (a === "friends" && b && c === "messages" && method === "POST") return sendFriendMessage(viewer, b, body);
  if (a === "friends" && b && c === "read" && method === "POST") return markFriendThreadRead(viewer, b);
  if (a === "friends" && b && !c && method === "DELETE") return removeFriend(viewer, b);
  if (a === "friends" && b === "notices" && c && d === "alerted" && method === "POST") return markFriendNotice(viewer, c, "alerted");
  if (a === "friends" && b === "notices" && c && d === "seen" && method === "POST") return markFriendNotice(viewer, c, "seen");
  if (a === "friends" && b === "notices" && c === "seen" && method === "POST") return markFriendNoticesSeen(viewer, body);
  if (a === "group-threads" && !b && method === "GET") return listGroupThreads(viewer);
  if (a === "group-threads" && b && c === "messages" && method === "GET") return getGroupMessages(viewer, b);
  if (a === "group-threads" && b && c === "messages" && method === "POST") return sendGroupMessage(viewer, b, body);
  if (a === "group-threads" && b && c === "read" && method === "POST") return markGroupThreadRead(viewer, b);

  if (a === "checkout" && b === "quote" && method === "POST") return quoteCheckout(body);
  if (a === "checkout" && b === "complete" && method === "POST") return completeCheckout(viewer, body);
  if (a === "checkout" && b === "orders" && c && d === "paid" && method === "POST") return markCheckoutPaid(viewer, c);

  if (a === "media" && !b && method === "POST") return uploadMedia(request, viewer);

  void d;
  return notFound();
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as Record<string, unknown>;
  } catch {
    return {};
  }
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}
function num(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}
function bool(value: unknown): boolean {
  return value === true || value === "true";
}

function safeVideoUrl(value: unknown): string | null {
  const raw = str(value);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function studioVideoId(viewer: Viewer, value: unknown): Promise<string | null | Response> {
  const mediaId = str(value);
  if (!mediaId) return null;
  const media = await sqlOne<{ mime: string }>(
    "select mime from media where id = $1 and scope = $2",
    [mediaId, viewer.scope],
  );
  if (!media || !media.mime.startsWith("video/")) return badRequest("Choose a video uploaded in this studio");
  return mediaId;
}

async function clientInScope(viewer: Viewer, clientId: string) {
  if (viewer.kind === "client" && viewer.clientId !== clientId) return null;
  const client = await sqlOne<Record<string, unknown>>(
    "select * from clients where id = $1 and scope = $2",
    [clientId, viewer.scope],
  );
  if (!client) return null;
  if (!trainerCanSeeClient(viewer, client)) throw new ClientAccessDenied();
  return client;
}

async function sessionInScope(viewer: Viewer, sessionId: string) {
  const session = await sqlOne<{ id: string; client_id: string }>(
    `select s.id, s.client_id from workout_sessions s join clients c on c.id = s.client_id
     where s.id = $1 and c.scope = $2`,
    [sessionId, viewer.scope],
  );
  if (!session) return null;
  if (viewer.kind === "client" && viewer.clientId !== session.client_id) {
    throw new ClientAccessDenied("You can only open your own workout logs");
  }
  if (viewer.kind === "trainer") await clientInScope(viewer, session.client_id);
  return session;
}

async function getMe(viewer: Viewer) {
  const prefs = await ensurePrefs(viewer);
  const clients = viewer.kind === "client" && viewer.clientId
    ? await sql("select id, name from clients where id = $1 and scope = $2", [viewer.clientId, viewer.scope])
    : await sql(
        `select id, name from clients
         where scope = $1
           and ($2::boolean or assigned_trainer_id is null or assigned_trainer_id = $3)
         order by name`,
        [viewer.scope, viewer.kind !== "trainer" || isManagerRole(viewer.role), viewer.sub],
      );
  return json({
    viewer: {
      name: viewer.name,
      email: viewer.email,
      simulated: viewer.simulated,
      role: viewer.role ?? "Trainer",
      kind: viewer.kind ?? "trainer",
    },
    prefs,
    clients,
    today: studioToday(),
  });
}

async function restTimerSoundFor(viewer: Viewer) {
  const row = await sqlOne<{ rest_timer_sound: string }>(
    "select rest_timer_sound from viewer_prefs where viewer_sub = $1 and scope = $2",
    [viewer.sub, viewer.scope],
  );
  return normalizeRestTimerSound(row?.rest_timer_sound);
}

async function ensurePrefs(viewer: Viewer) {
  const prefs = await loadPrefs(viewer);
  return { ...prefs, rest_timer_sound: await restTimerSoundFor(viewer) };
}

async function loadPrefs(viewer: Viewer) {
  if (viewer.kind === "client" && viewer.clientId) {
    const existing = await sqlOne<{ view_mode: string; active_client_id: string | null }>(
      "select view_mode, active_client_id from viewer_prefs where viewer_sub = $1 and scope = $2",
      [viewer.sub, viewer.scope],
    );
    if (!existing) {
      await sql(
        "insert into viewer_prefs (viewer_sub, scope, view_mode, active_client_id) values ($1,$2,'client',$3)",
        [viewer.sub, viewer.scope, viewer.clientId],
      );
    } else if (existing.view_mode !== "client" || existing.active_client_id !== viewer.clientId) {
      await sql(
        "update viewer_prefs set view_mode = 'client', active_client_id = $1 where viewer_sub = $2 and scope = $3",
        [viewer.clientId, viewer.sub, viewer.scope],
      );
    }
    return { view_mode: "client", active_client_id: viewer.clientId };
  }
  const existing = await sqlOne<{
    view_mode: string;
    active_client_id: string | null;
  }>("select view_mode, active_client_id from viewer_prefs where viewer_sub = $1 and scope = $2", [
    viewer.sub,
    viewer.scope,
  ]);
  if (existing) {
    if (!existing.active_client_id) {
      const first = await sqlOne<{ id: string }>(
        `select id from clients
         where scope = $1 and ($2::boolean or assigned_trainer_id is null or assigned_trainer_id = $3)
         order by name limit 1`,
        [viewer.scope, viewer.kind !== "trainer" || isManagerRole(viewer.role), viewer.sub],
      );
      if (first) {
        await sql(
          "update viewer_prefs set active_client_id = $1 where viewer_sub = $2 and scope = $3",
          [first.id, viewer.sub, viewer.scope],
        );
        return { view_mode: existing.view_mode, active_client_id: first.id };
      }
    }
    return existing;
  }
  const first = await sqlOne<{ id: string }>(
    `select id from clients
     where scope = $1 and ($2::boolean or assigned_trainer_id is null or assigned_trainer_id = $3)
     order by name limit 1`,
    [viewer.scope, viewer.kind !== "trainer" || isManagerRole(viewer.role), viewer.sub],
  );
  await sql(
    "insert into viewer_prefs (viewer_sub, scope, view_mode, active_client_id) values ($1,$2,$3,$4)",
    [viewer.sub, viewer.scope, "coach", first?.id ?? null],
  );
  return { view_mode: "coach", active_client_id: first?.id ?? null };
}

async function savePrefs(viewer: Viewer, body: Record<string, unknown>) {
  await ensurePrefs(viewer);
  if (body.rest_timer_sound !== undefined) {
    const sound = normalizeRestTimerSound(body.rest_timer_sound);
    if (String(body.rest_timer_sound) !== sound) return badRequest("Choose a rest timer sound");
    await sql(
      "update viewer_prefs set rest_timer_sound = $1 where viewer_sub = $2 and scope = $3",
      [sound, viewer.sub, viewer.scope],
    );
  }
  if (viewer.kind === "client") return getMe(viewer);
  const viewMode = str(body.view_mode);
  const clientId = str(body.active_client_id);
  if (viewMode && viewMode !== "coach" && viewMode !== "client") {
    return badRequest("view_mode must be coach or client");
  }
  if (clientId) {
    const client = await clientInScope(viewer, clientId);
    if (!client) return notFound("Client not found");
  }
  if (viewMode || clientId) {
    await sql(
      `update viewer_prefs
       set view_mode = coalesce(nullif($1, ''), view_mode),
           active_client_id = coalesce(nullif($2, '')::uuid, active_client_id)
       where viewer_sub = $3 and scope = $4`,
      [viewMode, clientId, viewer.sub, viewer.scope],
    );
  }
  return getMe(viewer);
}

async function listTrainers(viewer: Viewer) {
  if (viewer.kind !== "trainer") return json({ error: "Trainer access required" }, 403);
  return json(
    await sql(
      "select id, name, email, role from trainer_accounts where scope = $1 order by name",
      [viewer.scope],
    ),
  );
}

function statusFilter(url: URL) {
  const status = url.searchParams.get("status") || "active";
  if (status === "inactive") return "and c.status = 'inactive'";
  if (status === "all") return "";
  return "and c.status = 'active'";
}

function trainerFilterClause(viewer: Viewer, url: URL | undefined, startIndex: number) {
  const manager = viewer.kind !== "trainer" || isManagerRole(viewer.role);
  if (!manager) {
    return {
      sql: `and (c.assigned_trainer_id is null or c.assigned_trainer_id = $${startIndex})`,
      params: [viewer.sub] as unknown[],
    };
  }
  const filter = url?.searchParams.get("trainer") || "all";
  if (filter === "unassigned") return { sql: "and c.assigned_trainer_id is null", params: [] as unknown[] };
  if (filter && filter !== "all") {
    return { sql: `and c.assigned_trainer_id = $${startIndex}`, params: [filter] as unknown[] };
  }
  return { sql: "", params: [] as unknown[] };
}

async function listClients(viewer: Viewer) {
  const filter = trainerFilterClause(viewer, undefined, 2);
  return json(
    await sql(
      `select c.*, co.name as coach_name, t.name as assigned_trainer_name, p.name as program_name
       from clients c
       left join coaches co on co.id = c.coach_id
       left join trainer_accounts t on t.id = c.assigned_trainer_id
       left join programs p on p.id = c.program_id
       where c.scope = $1
       ${filter.sql}
       order by c.name`,
      [viewer.scope, ...filter.params],
    ),
  );
}

async function getDashboard(viewer: Viewer, url: URL) {
  const today = studioToday();
  const weekStart = startOfWeek(today);
  const filter = trainerFilterClause(viewer, url, 2);
  const clients = await sql<Record<string, unknown> & { id: string; days_per_week: number | null }>(
    `select c.*, co.name as coach_name, t.name as assigned_trainer_name, p.name as program_name, p.days_per_week, ph.name as phase_name
     from clients c
     left join coaches co on co.id = c.coach_id
     left join trainer_accounts t on t.id = c.assigned_trainer_id
     left join programs p on p.id = c.program_id
     left join program_phases ph on ph.id = p.current_phase_id
     where c.scope = $1
     ${filter.sql}
     ${statusFilter(url)}
     order by c.name`,
    [viewer.scope, ...filter.params],
  );
  const roster = [];
  for (const client of clients) {
    const completed = await sqlOne<{ n: string }>(
      `select count(*)::text as n from workout_sessions
       where client_id = $1 and status = 'completed' and started_at::date >= $2::date`,
      [client.id, weekStart],
    );
    const foodDays = await sqlOne<{ n: string }>(
      `select count(distinct logged_on)::text as n from nutrition_logs
       where client_id = $1 and logged_on >= $2::date`,
      [client.id, weekStart],
    );
    const habitsDone = await sqlOne<{ n: string }>(
      `select count(*)::text as n from habit_logs
       where client_id = $1 and logged_on = $2::date and completed = true`,
      [client.id, today],
    );
    const unread = await sqlOne<{ n: string }>(
      `select count(*)::text as n
       from messages m
       left join message_thread_reads r
         on r.client_id = m.client_id and r.viewer_kind = 'trainer' and r.viewer_id = $2
       where m.client_id = $1 and m.sender_role = 'client'
         and (r.last_read_at is null or m.created_at > r.last_read_at)`,
      [client.id, viewer.sub],
    );
    const workoutsDone = Number(completed?.n ?? 0);
    const expected = Math.min(Number(client.days_per_week ?? 0), studioWeekday(today));
    let compliance = "On track";
    if (workoutsDone + 1 < expected || Number(foodDays?.n ?? 0) === 0) compliance = "Needs check-in";
    if (workoutsDone === 0 && expected >= 2) compliance = "At risk";
    roster.push({
      ...client,
      workouts_done: workoutsDone,
      workouts_expected: expected,
      food_days: Number(foodDays?.n ?? 0),
      habits_done: Number(habitsDone?.n ?? 0),
      unread: Number(unread?.n ?? 0),
      compliance,
    });
  }
  const coaches = await sql("select * from coaches where scope = $1 order by name", [viewer.scope]);
  const trainers = await sql(
    "select id, name, email, role from trainer_accounts where scope = $1 order by name",
    [viewer.scope],
  );
  const pendingFilter = trainerFilterClause(viewer, url, 2);
  const pendingMacros = await sql(
    `select r.id, r.client_id, r.request_type, r.requested_note, r.created_at, c.name as client_name
     from macro_approval_requests r
     join clients c on c.id = r.client_id
     where c.scope = $1 and r.status = 'pending'
     ${pendingFilter.sql}
     order by r.created_at`,
    [viewer.scope, ...pendingFilter.params],
  );
  return json({
    today,
    roster,
    coaches,
    trainers,
    manager: viewer.kind === "trainer" && isManagerRole(viewer.role),
    pending_macros: pendingMacros,
  });
}

async function coachIdForTrainer(scope: string, trainerId: string | null) {
  if (!trainerId) return null;
  const trainer = await sqlOne<{ name: string; email: string }>(
    "select name, email from trainer_accounts where id = $1 and scope = $2",
    [trainerId, scope],
  );
  if (!trainer) return null;
  const coach = await sqlOne<{ id: string }>(
    `select id from coaches
     where scope = $1 and (lower(coalesce(email, '')) = lower($2) or name = $3)
     order by name limit 1`,
    [scope, trainer.email, trainer.name],
  );
  return coach?.id ?? null;
}

async function resolveAssignedTrainer(viewer: Viewer, value: unknown) {
  if (value === undefined) return { id: null as string | null, provided: false };
  const raw = value === null ? "" : str(value);
  if (!raw || raw === "unassigned") return { id: null, provided: true };
  const trainer = await sqlOne<{ id: string }>(
    "select id from trainer_accounts where id = $1 and scope = $2",
    [raw, viewer.scope],
  );
  if (!trainer) return { error: badRequest("Trainer not found") };
  if (viewer.kind === "trainer" && !isManagerRole(viewer.role) && trainer.id !== viewer.sub) {
    return { error: json({ error: "You can only assign clients to yourself or leave them unassigned" }, 403) };
  }
  return { id: trainer.id, provided: true };
}

async function createClient(viewer: Viewer, body: Record<string, unknown>) {
  const name = str(body.name);
  const email = str(body.email);
  if (!name || !email) return badRequest("Name and email are required");
  const assigned = await resolveAssignedTrainer(
    viewer,
    body.assigned_trainer_id === undefined && viewer.kind === "trainer" && !isManagerRole(viewer.role)
      ? viewer.sub
      : body.assigned_trainer_id ?? "",
  );
  if ("error" in assigned && assigned.error) return assigned.error;
  const assignedId = "id" in assigned ? assigned.id : null;
  const coachId = str(body.coach_id) || (await coachIdForTrainer(viewer.scope, assignedId));
  if (coachId) {
    const coach = await sqlOne("select id from coaches where id = $1 and scope = $2", [
      coachId,
      viewer.scope,
    ]);
    if (!coach) return badRequest("Coach not found");
  }
  const id = randomUUID();
  const programId = str(body.program_id) || null;
  await sql(
    `insert into clients (id, scope, name, email, coach_id, assigned_trainer_id, membership, program_id, status, calorie_target, protein_target, carb_target, fat_target, notes, start_date, current_week)
     values ($1,$2,$3,$4,$5,$6,$7,$8,'active',$9,$10,$11,$12,$13,$14,1)`,
    [
      id,
      viewer.scope,
      name,
      email,
      coachId,
      assignedId,
      str(body.membership, "coaching") || "coaching",
      programId,
      num(body.calorie_target, 1800),
      num(body.protein_target, 120),
      num(body.carb_target, 160),
      num(body.fat_target, 55),
      str(body.notes),
      studioToday(),
    ],
  );
  await seedDayTargets(
    id,
    {
      calorie_target: num(body.calorie_target, 1800),
      protein_target: num(body.protein_target, 120),
      carb_target: num(body.carb_target, 160),
      fat_target: num(body.fat_target, 55),
    },
    await trainingWeekdaysForProgram(programId),
  );
  await sql(
    `insert into client_accounts (id, scope, client_id, name, email, password_hash)
     values ($1,$2,$3,$4,$5,null)`,
    [randomUUID(), viewer.scope, id, name, email.toLowerCase()],
  );
  await syncClientGroupMembership(viewer.scope, id, assignedId, "active");
  return getClient(viewer, id);
}

async function setClientActive(viewer: Viewer, clientId: string, active: boolean) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const status = active ? "active" : "inactive";
  await sql("update clients set status = $1 where id = $2 and scope = $3", [status, clientId, viewer.scope]);
  if (!active) {
    await sql(
      `delete from client_sessions
       where client_account_id in (select id from client_accounts where client_id = $1)`,
      [clientId],
    );
  }
  await syncClientGroupMembership(
    viewer.scope,
    clientId,
    client.assigned_trainer_id ? String(client.assigned_trainer_id) : null,
    status,
  );
  return getClient(viewer, clientId);
}

async function getClient(viewer: Viewer, clientId: string) {
  const visible = await clientInScope(viewer, clientId);
  if (!visible) return notFound("Client not found");
  const client = await sqlOne(
    `select c.*, co.name as coach_name, t.name as assigned_trainer_name, p.name as program_name, ph.name as phase_name
     from clients c
     left join coaches co on co.id = c.coach_id
     left join trainer_accounts t on t.id = c.assigned_trainer_id
     left join programs p on p.id = c.program_id
     left join program_phases ph on ph.id = p.current_phase_id
     where c.id = $1 and c.scope = $2`,
    [clientId, viewer.scope],
  );
  if (!client) return notFound("Client not found");
  const sessions = await sql<Record<string, unknown>>(
    `select s.*, w.name as workout_name, w.week_number, w.day_number, s.workout_id, w.source
     from workout_sessions s
     join workouts w on w.id = s.workout_id
     where s.client_id = $1
     order by s.started_at desc
     limit 12`,
    [clientId],
  );
  const cardio = await sql<Record<string, unknown>>(
    `select id, activity, scheduled_on, duration_min, completed, source
     from client_cardio_sessions
     where client_id = $1 and source = 'client'
     order by scheduled_on desc
     limit 12`,
    [clientId],
  );
  return json({ client, sessions: await withSessionSubstitutions(sessions), client_cardio: cardio });
}

async function updateClient(viewer: Viewer, clientId: string, body: Record<string, unknown>) {
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  if (body.assigned_trainer_id !== undefined) {
    const assigned = await resolveAssignedTrainer(viewer, body.assigned_trainer_id);
    if ("error" in assigned && assigned.error) return assigned.error;
    const assignedId = "id" in assigned ? assigned.id : null;
    const coachId = await coachIdForTrainer(viewer.scope, assignedId);
    await sql(
      "update clients set assigned_trainer_id = $1, coach_id = coalesce($2, coach_id) where id = $3 and scope = $4",
      [assignedId, coachId, clientId, viewer.scope],
    );
    const statusRow = await sqlOne<{ status: string }>("select status from clients where id = $1", [clientId]);
    await syncClientGroupMembership(viewer.scope, clientId, assignedId, statusRow?.status ?? "active");
  }
  const macroTouched =
    body.calorie_target !== undefined ||
    body.protein_target !== undefined ||
    body.carb_target !== undefined ||
    body.fat_target !== undefined ||
    body.sodium_limit_mg !== undefined;
  const beforeMacros = macroTouched ? await clientMacroSnapshots(clientId) : null;
  const nextEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (nextEmail) {
    const taken = await sqlOne<{ id: string }>(
      `select id from client_accounts
       where scope = $1 and lower(email) = $2 and client_id <> $3`,
      [viewer.scope, nextEmail, clientId],
    );
    if (taken) return badRequest("Another client already uses that login email");
  }
  await sql(
    `update clients set
       name = coalesce(nullif($1, ''), name),
       email = coalesce(nullif($2, ''), email),
       coach_id = coalesce(nullif($3, '')::uuid, coach_id),
       membership = coalesce(nullif($4, ''), membership),
       program_id = case when $5 = '' then program_id when $5 = 'none' then null else $5::uuid end,
       notes = coalesce($6, notes),
       calorie_target = coalesce($7, calorie_target),
       protein_target = coalesce($8, protein_target),
       carb_target = coalesce($9, carb_target),
       fat_target = coalesce($10, fat_target),
       current_week = coalesce($11, current_week),
       status = coalesce(nullif($12, ''), status),
       water_target_oz = coalesce($15, water_target_oz),
       nutrition_notes = coalesce($16, nutrition_notes),
       can_edit_own_macros = coalesce($17, can_edit_own_macros),
       macro_variance_mode = coalesce($18, macro_variance_mode),
       macro_variance_value = coalesce($19, macro_variance_value),
       sodium_limit_mg = coalesce($20, sodium_limit_mg),
       sugar_limit_g = case when $28 then $21 else sugar_limit_g end,
       saturated_fat_limit_g = case when $29 then $22 else saturated_fat_limit_g end,
       cholesterol_limit_mg = case when $30 then $23 else cholesterol_limit_mg end,
       potassium_goal_mg = case when $31 then $24 else potassium_goal_mg end,
       calcium_goal_mg = case when $32 then $25 else calcium_goal_mg end,
       iron_goal_mg = case when $33 then $26 else iron_goal_mg end,
       vitamin_d_goal_mcg = case when $34 then $27 else vitamin_d_goal_mcg end
     where id = $13 and scope = $14`,
    [
      str(body.name),
      str(body.email),
      str(body.coach_id),
      str(body.membership),
      body.program_id === null ? "none" : str(body.program_id),
      typeof body.notes === "string" ? body.notes : null,
      body.calorie_target === undefined ? null : num(body.calorie_target),
      body.protein_target === undefined ? null : num(body.protein_target),
      body.carb_target === undefined ? null : num(body.carb_target),
      body.fat_target === undefined ? null : num(body.fat_target),
      body.current_week === undefined ? null : num(body.current_week),
      str(body.status),
      clientId,
      viewer.scope,
      body.water_target_oz === undefined ? null : num(body.water_target_oz),
      typeof body.nutrition_notes === "string" ? body.nutrition_notes : null,
      typeof body.can_edit_own_macros === "boolean" ? body.can_edit_own_macros : null,
      body.macro_variance_mode === "grams" || body.macro_variance_mode === "percent" ? body.macro_variance_mode : null,
      body.macro_variance_value === undefined ? null : Math.max(0, num(body.macro_variance_value, 5)),
      body.sodium_limit_mg === undefined ? null : num(body.sodium_limit_mg, 2300),
      optionalWatch(body.sugar_limit_g),
      optionalWatch(body.saturated_fat_limit_g),
      optionalWatch(body.cholesterol_limit_mg),
      optionalWatch(body.potassium_goal_mg),
      optionalWatch(body.calcium_goal_mg),
      optionalWatch(body.iron_goal_mg),
      optionalWatch(body.vitamin_d_goal_mcg),
      body.sugar_limit_g !== undefined,
      body.saturated_fat_limit_g !== undefined,
      body.cholesterol_limit_mg !== undefined,
      body.potassium_goal_mg !== undefined,
      body.calcium_goal_mg !== undefined,
      body.iron_goal_mg !== undefined,
      body.vitamin_d_goal_mcg !== undefined,
    ],
  );
  if (typeof body.email === "string") {
    await sql(
      `insert into client_accounts (id, scope, client_id, name, email, password_hash)
       values ($1,$2,$3,$4,$5,null)
       on conflict (scope, client_id) do update set email = excluded.email, name = excluded.name`,
      [randomUUID(), viewer.scope, clientId, String(client.name), nextEmail || null],
    );
    if (nextEmail) {
      await sql("update clients set email = $1 where id = $2 and scope = $3", [nextEmail, clientId, viewer.scope]);
    }
  }
  if (beforeMacros) {
    if (body.calorie_target !== undefined || body.protein_target !== undefined || body.carb_target !== undefined || body.fat_target !== undefined) {
      await sql(
        `update client_day_targets set
           calorie_target = coalesce($2, calorie_target),
           protein_target = coalesce($3, protein_target),
           carb_target = coalesce($4, carb_target),
           fat_target = coalesce($5, fat_target)
         where client_id = $1`,
        [
          clientId,
          body.calorie_target === undefined ? null : num(body.calorie_target),
          body.protein_target === undefined ? null : num(body.protein_target),
          body.carb_target === undefined ? null : num(body.carb_target),
          body.fat_target === undefined ? null : num(body.fat_target),
        ],
      );
    }
    await recordMacroGoalHistory(viewer, clientId, beforeMacros, str(body.note));
  }
  return getClient(viewer, clientId);
}

async function listPrograms(viewer: Viewer, url: URL) {
  const kind = url.searchParams.get("kind")?.trim() || "master";
  const params: unknown[] = [viewer.scope];
  let where = "p.scope = $1";
  if (kind !== "all") {
    params.push(kind === "client" ? "client" : "master");
    where += ` and p.program_kind = $${params.length}`;
  }
  if (viewer.kind === "trainer" && !isManagerRole(viewer.role) && kind !== "master") {
    params.push(viewer.sub);
    where += ` and (
      p.program_kind = 'master'
      or exists (
        select 1 from clients c
        where c.program_id = p.id
          and (c.assigned_trainer_id is null or c.assigned_trainer_id = $${params.length})
      )
    )`;
  }
  return json(
    await sql(
      `select p.*,
              ph.name as phase_name,
              ph.duration_weeks as phase_weeks,
              (select count(*) from workouts w where w.program_id = p.id and w.week_number = 1) as workout_count,
              (select count(*) from clients c where c.program_id = p.id) as client_count
       from programs p
       left join program_phases ph on ph.id = p.current_phase_id
       where ${where}
       order by p.name`,
      params,
    ),
  );
}

async function createProgram(viewer: Viewer, body: Record<string, unknown>) {
  const name = str(body.name);
  if (!name) return badRequest("Program name is required");
  const id = randomUUID();
  const phaseId = randomUUID();
  const weeks = num(body.duration_weeks, 4);
  await sql(
    `insert into programs (id, scope, name, description, days_per_week, duration_weeks, location, is_premade, price_monthly_cents, price_yearly_cents, current_phase_id, program_kind)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'master')`,
    [
      id,
      viewer.scope,
      name,
      str(body.description),
      num(body.days_per_week, 4),
      weeks,
      str(body.location, "studio") || "studio",
      bool(body.is_premade),
      num(body.price_monthly_cents, 4900),
      num(body.price_yearly_cents, 29900),
      phaseId,
    ],
  );
  await sql(
    `insert into program_phases (id, program_id, name, phase_number, duration_weeks, sort_order, note)
     values ($1,$2,$3,1,$4,1,'')`,
    [phaseId, id, "Phase 1", weeks],
  );
  return getProgram(viewer, id);
}

async function getProgram(viewer: Viewer, programId: string) {
  const program = await sqlOne("select * from programs where id = $1 and scope = $2", [
    programId,
    viewer.scope,
  ]);
  if (!program) return notFound("Program not found");
  if (String(program.program_kind || "master") !== "master") {
    const owner = await sqlOne<{ id: string }>(
      "select id from clients where program_id = $1 and scope = $2",
      [programId, viewer.scope],
    );
    if (owner) {
      const visible = await clientInScope(viewer, owner.id);
      if (!visible) return notFound("Program not found");
    }
  }
  const workouts = await sql<Record<string, unknown>>(
    "select * from workouts where program_id = $1 order by week_number, day_number",
    [programId],
  );
  const detailed = [];
  for (const workout of workouts) {
    const exercises = await sql(
      `select we.*, e.name as exercise_name, e.muscle_group, e.equipment, e.cues, e.video_url, e.media_id, e.tracking
       from workout_exercises we
       join exercises e on e.id = we.exercise_id
       where we.workout_id = $1
       order by we.sort_order`,
      [workout.id],
    );
    detailed.push({ ...workout, exercises });
  }
  const assignedFilter = trainerFilterClause(viewer, undefined, 3);
  const assigned = await sql(
    `select c.id, c.name, c.current_week from clients c
     where c.program_id = $1 and c.scope = $2
     ${assignedFilter.sql}
     order by c.name`,
    [programId, viewer.scope, ...assignedFilter.params],
  );
  const phases = await sql(
    "select * from program_phases where program_id = $1 order by sort_order, phase_number",
    [programId],
  );
  const calendar = await sql(
    "select weekday, label, workout_name from program_calendar where program_id = $1 order by weekday",
    [programId],
  );
  return json({ program, phases, workouts: detailed, assigned, calendar });
}

async function updateProgram(viewer: Viewer, programId: string, body: Record<string, unknown>) {
  const program = await sqlOne("select id from programs where id = $1 and scope = $2", [
    programId,
    viewer.scope,
  ]);
  if (!program) return notFound("Program not found");
  await sql(
    `update programs set
       name = coalesce(nullif($1, ''), name),
       description = coalesce($2, description),
       days_per_week = coalesce($3, days_per_week),
       duration_weeks = coalesce($4, duration_weeks),
       location = coalesce(nullif($5, ''), location),
       is_premade = coalesce($6, is_premade)
     where id = $7`,
    [
      str(body.name),
      typeof body.description === "string" ? body.description : null,
      body.days_per_week === undefined ? null : num(body.days_per_week),
      body.duration_weeks === undefined ? null : num(body.duration_weeks),
      str(body.location),
      typeof body.is_premade === "boolean" ? body.is_premade : null,
      programId,
    ],
  );
  return getProgram(viewer, programId);
}

async function deleteProgram(viewer: Viewer, programId: string) {
  const program = await sqlOne("select id from programs where id = $1 and scope = $2", [
    programId,
    viewer.scope,
  ]);
  if (!program) return notFound("Program not found");
  await sql("update clients set program_id = null where program_id = $1", [programId]);
  await sql("delete from programs where id = $1", [programId]);
  return json({ ok: true });
}

async function assignProgram(viewer: Viewer, programId: string, body: Record<string, unknown>) {
  const program = await sqlOne<{ id: string; name: string; program_kind: string }>(
    "select id, name, program_kind from programs where id = $1 and scope = $2",
    [programId, viewer.scope],
  );
  if (!program) return notFound("Program not found");
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const assignedId =
    program.program_kind === "client" && String(client.program_id ?? "") === program.id
      ? program.id
      : await cloneProgramForClient(viewer, program.id, String(client.name));
  await sql("update clients set program_id = $1, current_week = $2 where id = $3", [
    assignedId,
    num(body.current_week, 1),
    clientId,
  ]);
  return getProgram(viewer, programId);
}

async function cloneProgramForClient(viewer: Viewer, sourceId: string, clientName: string) {
  const source = await sqlOne<Record<string, unknown>>(
    "select * from programs where id = $1 and scope = $2",
    [sourceId, viewer.scope],
  );
  if (!source) throw new Error("Program not found");
  const programId = randomUUID();
  await sql(
    `insert into programs (id, scope, name, description, days_per_week, duration_weeks, location, is_premade, price_monthly_cents, price_yearly_cents, optional_saturday, program_kind)
     values ($1,$2,$3,$4,$5,$6,$7,false,$8,$9,$10,'client')`,
    [
      programId,
      viewer.scope,
      `${clientName}'s program`,
      source.description ?? "",
      source.days_per_week,
      source.duration_weeks,
      source.location ?? "studio",
      source.price_monthly_cents ?? 0,
      source.price_yearly_cents ?? 0,
      source.optional_saturday ?? "",
    ],
  );
  const phaseMap = new Map<string, string>();
  const phases = await sql<Record<string, unknown>>(
    "select * from program_phases where program_id = $1 order by sort_order, phase_number",
    [sourceId],
  );
  for (const phase of phases) {
    const next = randomUUID();
    phaseMap.set(String(phase.id), next);
    await sql(
      `insert into program_phases (id, program_id, name, phase_number, duration_weeks, sort_order, note, starts_on, ends_on)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        next,
        programId,
        phase.name,
        phase.phase_number,
        phase.duration_weeks,
        phase.sort_order,
        phase.note ?? "",
        phase.starts_on ?? null,
        phase.ends_on ?? null,
      ],
    );
  }
  const currentPhase = source.current_phase_id ? phaseMap.get(String(source.current_phase_id)) ?? null : null;
  await sql("update programs set current_phase_id = $1 where id = $2", [currentPhase, programId]);
  const workoutMap = new Map<string, string>();
  const workouts = await sql<Record<string, unknown>>(
    "select * from workouts where program_id = $1 order by week_number, day_number",
    [sourceId],
  );
  for (const workout of workouts) {
    const next = randomUUID();
    workoutMap.set(String(workout.id), next);
    await sql(
      `insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        next,
        programId,
        workout.phase_id ? phaseMap.get(String(workout.phase_id)) ?? null : null,
        workout.week_number,
        workout.day_number,
        workout.weekday,
        workout.name,
        workout.focus ?? "",
        workout.est_duration_min ?? null,
        workout.instruction ?? "",
      ],
    );
  }
  const workoutIds = [...workoutMap.keys()];
  if (workoutIds.length) {
    const moves = await sql<Record<string, unknown>>(
      "select * from workout_exercises where workout_id = any($1::uuid[])",
      [workoutIds],
    );
    for (const move of moves) {
      await sql(
        `insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label, set_plan)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb)`,
        [
          randomUUID(),
          workoutMap.get(String(move.workout_id)),
          move.exercise_id,
          move.sort_order,
          move.is_finisher,
          move.sets,
          move.reps,
          move.target_load ?? "",
          move.target_rpe ?? "",
          move.rest_seconds,
          move.notes ?? "",
          move.group_tag ?? null,
          move.sets_label ?? "",
          move.rest_label ?? "",
          JSON.stringify(parseSetPlan(move.set_plan)),
        ],
      );
    }
  }
  const calendar = await sql<Record<string, unknown>>(
    "select weekday, label, workout_name from program_calendar where program_id = $1",
    [sourceId],
  );
  for (const row of calendar) {
    await sql(
      "insert into program_calendar (id, program_id, weekday, label, workout_name) values ($1,$2,$3,$4,$5)",
      [randomUUID(), programId, row.weekday, row.label, row.workout_name ?? null],
    );
  }
  return programId;
}

async function createWorkout(viewer: Viewer, programId: string, body: Record<string, unknown>) {
  const program = await sqlOne("select id from programs where id = $1 and scope = $2", [
    programId,
    viewer.scope,
  ]);
  if (!program) return notFound("Program not found");
  const name = str(body.name);
  if (!name) return badRequest("Workout name is required");
  const id = randomUUID();
  const programRow = await sqlOne<{ current_phase_id: string | null }>(
    "select current_phase_id from programs where id = $1",
    [programId],
  );
  await sql(
    `insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      id,
      programId,
      str(body.phase_id) || programRow?.current_phase_id || null,
      num(body.week_number, 1),
      num(body.day_number, 1),
      num(body.weekday, 1),
      name,
      str(body.focus),
      body.est_duration_min === undefined ? null : num(body.est_duration_min),
      str(body.instruction),
    ],
  );
  return getProgram(viewer, programId);
}

async function workoutInScope(viewer: Viewer, workoutId: string) {
  return sqlOne<Record<string, unknown>>(
    `select w.* from workouts w
     left join programs p on p.id = w.program_id
     left join clients c on c.id = w.client_id
     where w.id = $1 and (p.scope = $2 or c.scope = $2)`,
    [workoutId, viewer.scope],
  );
}

function workoutBelongsToClient(workout: Record<string, unknown>, client: Record<string, unknown>) {
  if (workout.client_id) return String(workout.client_id) === String(client.id);
  return String(workout.program_id ?? "") === String(client.program_id ?? "");
}

async function workoutAvailableToClient(workout: Record<string, unknown>, client: Record<string, unknown>) {
  if (workoutBelongsToClient(workout, client)) return true;
  if (!workout.program_id || !client.id) return false;
  const sub = await sqlOne<{ id: string }>(
    "select id from client_program_subscriptions where client_id = $1 and program_id = $2 limit 1",
    [client.id, workout.program_id],
  );
  return Boolean(sub);
}

async function updateWorkout(viewer: Viewer, workoutId: string, body: Record<string, unknown>) {
  const workout = await workoutInScope(viewer, workoutId);
  if (!workout) return notFound("Workout not found");
  await sql(
    `update workouts set
       name = coalesce(nullif($1, ''), name),
       focus = coalesce($2, focus),
       week_number = coalesce($3, week_number),
       day_number = coalesce($4, day_number),
       weekday = coalesce($5, weekday)
     where id = $6`,
    [
      str(body.name),
      typeof body.focus === "string" ? body.focus : null,
      body.week_number === undefined ? null : num(body.week_number),
      body.day_number === undefined ? null : num(body.day_number),
      body.weekday === undefined ? null : num(body.weekday),
      workoutId,
    ],
  );
  return getProgram(viewer, String(workout.program_id));
}

async function deleteWorkout(viewer: Viewer, workoutId: string) {
  const workout = await workoutInScope(viewer, workoutId);
  if (!workout) return notFound("Workout not found");
  await sql("delete from workouts where id = $1", [workoutId]);
  return json({ ok: true });
}

async function addWorkoutExercise(viewer: Viewer, workoutId: string, body: Record<string, unknown>) {
  const workout = await workoutInScope(viewer, workoutId);
  if (!workout) return notFound("Workout not found");
  const exerciseId = str(body.exercise_id);
  const exercise = await sqlOne("select id from exercises where id = $1 and scope = $2", [
    exerciseId,
    viewer.scope,
  ]);
  if (!exercise) return badRequest("Exercise not found");
  const max = await sqlOne<{ n: number }>(
    "select coalesce(max(sort_order), 0) as n from workout_exercises where workout_id = $1",
    [workoutId],
  );
  const finisher = bool(body.is_finisher);
  await sql(
    `insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [
      randomUUID(),
      workoutId,
      exerciseId,
      Number(max?.n ?? 0) + 1,
      finisher,
      num(body.sets, 3),
      str(body.reps, "10") || "10",
      str(body.target_load),
      str(body.target_rpe),
      finisher ? 0 : num(body.rest_seconds, 90),
      str(body.notes),
      str(body.group_tag) || null,
    ],
  );
  return getProgram(viewer, String(workout.program_id));
}

async function updateWorkoutExercise(viewer: Viewer, id: string, body: Record<string, unknown>) {
  const row = await sqlOne<Record<string, unknown>>(
    `select we.*, w.program_id from workout_exercises we
     join workouts w on w.id = we.workout_id
     join programs p on p.id = w.program_id
     where we.id = $1 and p.scope = $2`,
    [id, viewer.scope],
  );
  if (!row) return notFound("Workout exercise not found");
  const finisher = typeof body.is_finisher === "boolean" ? body.is_finisher : Boolean(row.is_finisher);
  const nextSets = body.sets === undefined ? num(row.sets, 3) : Math.max(1, num(body.sets, 3));
  let nextReps = str(body.reps) || String(row.reps ?? "10");
  let nextRest = finisher ? 0 : body.rest_seconds === undefined ? num(row.rest_seconds, 90) : num(body.rest_seconds);
  let plan = body.set_plan === undefined ? parseSetPlan(row.set_plan) : parseSetPlan(body.set_plan);
  if (plan.length) {
    plan = resizeSetPlan(plan, nextSets, nextReps, nextRest);
    if (body.set_plan === undefined && (body.reps !== undefined || body.rest_seconds !== undefined)) {
      plan = plan.map((item) => ({
        reps: body.reps !== undefined ? nextReps : item.reps,
        rest_seconds: body.rest_seconds !== undefined ? nextRest : item.rest_seconds,
      }));
    }
  }
  if (!plan.length || !setPlanIsVaried({ sets: nextSets, reps: nextReps, rest_seconds: nextRest, set_plan: plan })) {
    if (plan.length) {
      nextReps = plan[0].reps;
      nextRest = finisher ? 0 : plan[0].rest_seconds;
    }
    plan = [];
  } else {
    nextReps = plan[0].reps;
    nextRest = finisher ? 0 : plan[0].rest_seconds;
  }
  await sql(
    `update workout_exercises set
       sets = $1,
       reps = $2,
       target_load = coalesce($3, target_load),
       target_rpe = coalesce($4, target_rpe),
       rest_seconds = $5,
       is_finisher = $6,
       notes = coalesce($7, notes),
       sort_order = coalesce($8, sort_order),
       group_tag = $9,
       set_plan = $10::jsonb
     where id = $11`,
    [
      nextSets,
      nextReps,
      typeof body.target_load === "string" ? body.target_load : null,
      typeof body.target_rpe === "string" ? body.target_rpe : null,
      nextRest,
      finisher,
      typeof body.notes === "string" ? body.notes : null,
      body.sort_order === undefined ? null : num(body.sort_order),
      body.group_tag === undefined ? (row.group_tag ?? null) : str(body.group_tag) || null,
      JSON.stringify(plan),
      id,
    ],
  );
  return getProgram(viewer, String(row.program_id));
}

async function deleteWorkoutExercise(viewer: Viewer, id: string) {
  const row = await sqlOne(
    `select we.id from workout_exercises we
     join workouts w on w.id = we.workout_id
     join programs p on p.id = w.program_id
     where we.id = $1 and p.scope = $2`,
    [id, viewer.scope],
  );
  if (!row) return notFound("Workout exercise not found");
  await sql("delete from workout_exercises where id = $1", [id]);
  return json({ ok: true });
}

function programWeekForDate(currentWeek: number, date: string, today: string) {
  const startToday = Date.parse(`${startOfWeek(today)}T12:00:00Z`);
  const startDate = Date.parse(`${startOfWeek(date)}T12:00:00Z`);
  const offset = Math.round((startDate - startToday) / 86400000 / 7);
  return currentWeek + offset;
}

function phaseWeekForDate(startsOn: string | null | undefined, date: string, fallback: number) {
  if (!startsOn) return fallback;
  const start = Date.parse(`${startOfWeek(dateOnly(startsOn))}T12:00:00Z`);
  const target = Date.parse(`${startOfWeek(date)}T12:00:00Z`);
  return Math.round((target - start) / 86400000 / 7) + 1;
}

async function phaseForProgramDate(programId: string, date: string) {
  const dated = await sqlOne<{
    id: string;
    name: string;
    starts_on: string | null;
    ends_on: string | null;
    note: string;
  }>(
    `select id, name, starts_on, ends_on, note
     from program_phases
     where program_id = $1
       and starts_on is not null
       and starts_on <= $2::date
       and (ends_on is null or ends_on >= $2::date)
     order by starts_on desc, sort_order desc
     limit 1`,
    [programId, date],
  );
  if (dated) return dated;
  return sqlOne<{
    id: string;
    name: string;
    starts_on: string | null;
    ends_on: string | null;
    note: string;
  }>(
    `select ph.id, ph.name, ph.starts_on, ph.ends_on, ph.note
     from programs p
     join program_phases ph on ph.id = p.current_phase_id
     where p.id = $1`,
    [programId],
  );
}

async function scheduledWorkoutsForDate(clientId: string, date: string) {
  const client = await sqlOne<{ program_id: string | null; current_week: number }>(
    "select program_id, current_week from clients where id = $1",
    [clientId],
  );
  const today = studioToday();
  const clientWorkouts = await clientAddedWorkoutsForDate(clientId, date);
  if (!client?.program_id) return clientWorkouts;
  const phaseStart = await phaseForProgramDate(client.program_id, date);
  const weekNumber = phaseWeekForDate(
    phaseStart?.starts_on ? dateOnly(phaseStart.starts_on) : null,
    date,
    programWeekForDate(Number(client.current_week), date, today),
  );
  const weekday = studioWeekday(date);
  const template = await sql<Record<string, unknown>>(
    `select w.*, ph.name as phase_name
     from workouts w
     left join program_phases ph on ph.id = w.phase_id
     where w.program_id = $1 and w.week_number = $2 and w.weekday = $3
       and ($4::uuid is null or w.phase_id = $4::uuid or w.phase_id is null)
     order by w.day_number`,
    [client.program_id, weekNumber, weekday, phaseStart?.id ?? null],
  );
  const moves = await sql<{ workout_id: string; original_on: string; scheduled_on: string }>(
    `select workout_id, original_on, scheduled_on
     from client_workout_moves
     where client_id = $1 and (original_on = $2::date or scheduled_on = $2::date)`,
    [clientId, date],
  );
  const movedAway = new Set(
    moves.filter((move) => dateOnly(move.original_on) === date && dateOnly(move.scheduled_on) !== date).map((move) => move.workout_id),
  );
  const arriving = moves.filter((move) => dateOnly(move.scheduled_on) === date);
  const result = template.filter((workout) => !movedAway.has(String(workout.id)));
  for (const move of arriving) {
    if (result.some((workout) => String(workout.id) === move.workout_id)) continue;
    const workout = await sqlOne<Record<string, unknown>>(
      `select w.*, ph.name as phase_name
       from workouts w
       left join program_phases ph on ph.id = w.phase_id
       where w.id = $1 and w.program_id = $2`,
      [move.workout_id, client.program_id],
    );
    if (workout) result.push({ ...workout, moved_from: dateOnly(move.original_on) });
  }
  const skips = await sql<{ workout_id: string }>(
    "select workout_id from client_workout_skips where client_id = $1 and skipped_on = $2::date",
    [clientId, date],
  );
  const skipped = new Set(skips.map((row) => row.workout_id));
  const visible = result.filter((workout) => !skipped.has(String(workout.id)));
  for (const workout of visible) {
    const completed = await sqlOne<{ id: string }>(
      `select id from workout_sessions
       where client_id = $1 and workout_id = $2 and status = 'completed'
         and (coalesce(completed_at, started_at) at time zone 'America/Los_Angeles')::date = $3::date
       limit 1`,
      [clientId, workout.id, date],
    );
    if (completed) {
      workout.status = "completed";
      continue;
    }
    const open = await sqlOne<{ status: string }>(
      `select status from workout_sessions
       where client_id = $1 and workout_id = $2 and status = 'in_progress'
       order by started_at desc limit 1`,
      [clientId, workout.id],
    );
    workout.status = open?.status ?? "";
    workout.source = "program";
  }
  const extra = await subscriptionWorkoutsForDate(clientId, date, client.program_id);
  return [...visible, ...extra, ...clientWorkouts];
}

async function subscriptionWorkoutsForDate(clientId: string, date: string, primaryProgramId: string | null) {
  const subs = await sql<{ program_id: string; starts_on: string }>(
    `select program_id, starts_on from client_program_subscriptions
     where client_id = $1 and starts_on <= $2::date and ends_on >= $2::date
       and ($3::uuid is null or program_id <> $3)`,
    [clientId, date, primaryProgramId],
  );
  const weekday = studioWeekday(date);
  const rows: Record<string, unknown>[] = [];
  for (const sub of subs) {
    const week = Math.max(1, Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${dateOnly(sub.starts_on)}T12:00:00Z`)) / 86400000 / 7) + 1);
    const found = await sql<Record<string, unknown>>(
      `select w.*, p.name as phase_name from workouts w
       join programs p on p.id = w.program_id
       where w.program_id = $1 and w.week_number = $2 and w.weekday = $3`,
      [sub.program_id, week, weekday],
    );
    rows.push(...found.map((workout) => ({ ...workout, source: "program" })));
  }
  return rows;
}

async function clientAddedWorkoutsForDate(clientId: string, date: string) {
  const rows = await sql<Record<string, unknown>>(
    `select w.* from workouts w
     where w.client_id = $1 and w.source = 'client' and w.scheduled_on = $2::date
     order by w.name`,
    [clientId, date],
  );
  for (const workout of rows) {
    workout.source = "client";
    workout.scheduled_on = dateOnly(workout.scheduled_on);
    const completed = await sqlOne<{ id: string }>(
      `select id from workout_sessions
       where client_id = $1 and workout_id = $2 and status = 'completed'
       limit 1`,
      [clientId, workout.id],
    );
    if (completed) {
      workout.status = "completed";
      continue;
    }
    const open = await sqlOne<{ status: string }>(
      `select status from workout_sessions
       where client_id = $1 and workout_id = $2 and status = 'in_progress'
       order by started_at desc limit 1`,
      [clientId, workout.id],
    );
    workout.status = open?.status ?? "";
  }
  return rows;
}

async function phaseEndForClient(clientId: string) {
  const client = await sqlOne<{ program_id: string | null }>(
    "select program_id from clients where id = $1",
    [clientId],
  );
  if (!client?.program_id) return null;
  const phase = await phaseForProgramDate(client.program_id, studioToday());
  return phase?.ends_on ? dateOnly(phase.ends_on) : null;
}

async function cardioForDate(clientId: string, date: string) {
  const rows = await sql<Record<string, unknown>>(
    `select * from client_cardio_sessions
     where client_id = $1 and scheduled_on = $2::date
     order by created_at`,
    [clientId, date],
  );
  return rows.map((row) => ({
    ...row,
    scheduled_on: dateOnly(row.scheduled_on),
    duration_min: Number(row.duration_min),
    distance_mi: row.distance_mi == null ? null : Number(row.distance_mi),
    actual_duration_min: row.actual_duration_min == null ? null : Number(row.actual_duration_min),
    actual_distance_mi: row.actual_distance_mi == null ? null : Number(row.actual_distance_mi),
    completed: Boolean(row.completed),
    calories: row.calories == null ? null : Number(row.calories),
    distance_unit: row.distance_unit === "km" ? "km" : "mi",
    source: row.source === "client" ? "client" : "coach",
  }));
}

async function habitsForDate(clientId: string, date: string) {
  const habits = await sql<Record<string, unknown>>(
    `select h.*, coalesce(hl.completed, false) as completed
     from habits h
     left join habit_logs hl on hl.habit_id = h.id and hl.logged_on = $2::date
     where h.client_id = $1
     order by h.sort_order`,
    [clientId, date],
  );
  return habits
    .filter((habit) =>
      habitOccursOn(
        {
          starts_on: habit.starts_on ? dateOnly(habit.starts_on) : null,
          ends_on: habit.ends_on ? dateOnly(habit.ends_on) : null,
          repeat_mode: habit.repeat_mode ? String(habit.repeat_mode) : null,
          weekdays: Array.isArray(habit.weekdays)
            ? (habit.weekdays as number[]).map(Number)
            : typeof habit.weekdays === "string"
              ? String(habit.weekdays).replace(/[{}]/g, "").split(",").filter(Boolean).map(Number)
              : null,
          interval_days: habit.interval_days == null ? null : Number(habit.interval_days),
        },
        date,
      ),
    )
    .map((habit) => ({
      ...habit,
      starts_on: habit.starts_on ? dateOnly(habit.starts_on) : null,
      ends_on: habit.ends_on ? dateOnly(habit.ends_on) : null,
      completed: Boolean(habit.completed),
    }));
}

async function getClientWorkouts(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const client = await sqlOne<{
    id: string;
    program_id: string | null;
    current_week: number;
    program_name: string | null;
  }>(
    `select c.id, c.program_id, c.current_week, p.name as program_name
     from clients c
     left join programs p on p.id = c.program_id
     where c.id = $1`,
    [clientId],
  );
  const clientAdded = client
    ? await sql<Record<string, unknown>>(
        `select w.id, w.name, w.focus, w.weekday, w.scheduled_on, w.source,
                (select count(*)::int from workout_exercises we where we.workout_id = w.id) as exercise_count,
                (select s.status from workout_sessions s where s.client_id = $1 and s.workout_id = w.id order by s.started_at desc limit 1) as session_status,
                (select s.id from workout_sessions s where s.client_id = $1 and s.workout_id = w.id order by s.started_at desc limit 1) as session_id
         from workouts w
         where w.client_id = $1 and w.source = 'client'
         order by w.scheduled_on desc, w.name`,
        [clientId],
      )
    : [];
  const mappedClientWorkouts = clientAdded.map((row) => ({ ...row, scheduled_on: row.scheduled_on ? dateOnly(row.scheduled_on) : null, source: "client" }));
  if (!client?.program_id) {
    return json({ phase: null, week_number: client?.current_week ?? 1, workouts: [], client_workouts: mappedClientWorkouts, active_session: client ? await activeSession(clientId) : null });
  }
  const phase = await phaseForProgramDate(client.program_id, studioToday());
  const phaseStartsOn = phase?.starts_on ? dateOnly(phase.starts_on) : null;
  const today = studioToday();
  const weekNumber = phaseStartsOn
    ? Math.max(1, phaseWeekForDate(phaseStartsOn, today < phaseStartsOn ? phaseStartsOn : today, Number(client.current_week) || 1))
    : Number(client.current_week) || 1;
  const workouts = await sql<Record<string, unknown>>(
    `select w.id, w.name, w.focus, w.weekday, w.week_number, w.day_number, w.phase_id,
            (select count(*)::int from workout_exercises we where we.workout_id = w.id) as exercise_count,
            (
              select s.status from workout_sessions s
              where s.client_id = $3 and s.workout_id = w.id
              order by s.started_at desc limit 1
            ) as session_status,
            (
              select s.id from workout_sessions s
              where s.client_id = $3 and s.workout_id = w.id
              order by s.started_at desc limit 1
            ) as session_id
     from workouts w
     where w.program_id = $1
       and w.week_number = $2
       and ($4::uuid is null or w.phase_id = $4::uuid or w.phase_id is null)
     order by w.weekday, w.day_number`,
    [client.program_id, weekNumber, clientId, phase?.id ?? null],
  );
  const extraSubs = await sql<{ program_id: string; starts_on: string; name: string }>(
    `select s.program_id, s.starts_on, p.name
     from client_program_subscriptions s
     join programs p on p.id = s.program_id
     where s.client_id = $1 and ($2::uuid is null or s.program_id <> $2)
       and s.starts_on <= $3::date and s.ends_on >= $3::date`,
    [clientId, client.program_id, studioToday()],
  );
  for (const sub of extraSubs) {
    const week = Math.max(1, Math.round((Date.parse(`${studioToday()}T12:00:00Z`) - Date.parse(`${dateOnly(sub.starts_on)}T12:00:00Z`)) / 86400000 / 7) + 1);
    const extra = await sql<Record<string, unknown>>(
      `select w.id, w.name, w.focus, w.weekday, w.week_number, w.day_number, w.phase_id,
              (select count(*)::int from workout_exercises we where we.workout_id = w.id) as exercise_count
       from workouts w
       where w.program_id = $1 and w.week_number = $2
       order by w.weekday, w.day_number`,
      [sub.program_id, week],
    );
    workouts.push(...extra.map((workout) => ({ ...workout, focus: `${sub.name}${workout.focus ? ` · ${workout.focus}` : ""}` })));
  }
  const open = await activeSession(clientId);
  return json({
    active_session: open,
    program_name: client.program_name,
    week_number: weekNumber,
    phase: phase
      ? {
          id: phase.id,
          name: phase.name,
          starts_on: phase.starts_on ? dateOnly(phase.starts_on) : null,
          ends_on: phase.ends_on ? dateOnly(phase.ends_on) : null,
          note: phase.note,
        }
      : null,
    workouts,
    client_workouts: mappedClientWorkouts,
  });
}

async function recentClientExercises(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const rows = await sql<Record<string, unknown>>(
    `select e.id, e.name, e.muscle_group, e.equipment
     from exercises e
     join workout_exercises we on we.exercise_id = e.id
     join workout_sessions s on s.workout_id = we.workout_id
     where s.client_id = $1 and e.scope = $2
     group by e.id, e.name, e.muscle_group, e.equipment
     order by max(s.started_at) desc
     limit 8`,
    [clientId, viewer.scope],
  );
  return json(rows);
}

async function resolveClientExercise(viewer: Viewer, item: Record<string, unknown>) {
  const exerciseId = str(item.exercise_id);
  if (exerciseId) {
    const existing = await sqlOne<{ id: string }>("select id from exercises where id = $1 and scope = $2", [exerciseId, viewer.scope]);
    if (existing) return existing.id;
  }
  const name = str(item.custom_name) || str(item.name);
  if (!name) return null;
  const match = await sqlOne<{ id: string }>(
    "select id from exercises where scope = $1 and lower(name) = lower($2) limit 1",
    [viewer.scope, name],
  );
  if (match) return match.id;
  const id = randomUUID();
  await sql(
    `insert into exercises (id, scope, name, muscle_group, equipment, cues)
     values ($1,$2,$3,'Full body','Bodyweight','')`,
    [id, viewer.scope, name],
  );
  return id;
}

async function saveClientWorkout(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = viewer.kind === "client" ? viewer.clientId ?? "" : str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  if (viewer.kind === "client" && viewer.clientId !== clientId) return json({ error: "You can only add your own workouts" }, 403);
  const name = str(body.name).trim();
  if (!name) return badRequest("Name the workout");
  const scheduledOn = str(body.scheduled_on) || studioToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledOn)) return badRequest("Choose a date");
  const exercises = Array.isArray(body.exercises) ? body.exercises : [];
  if (!exercises.length) return badRequest("Add at least one exercise");
  const workoutId = str(body.id) || randomUUID();
  const existing = str(body.id)
    ? await sqlOne<{ id: string; client_id: string; source: string }>(
        "select id, client_id, source from workouts where id = $1",
        [workoutId],
      )
    : null;
  if (str(body.id)) {
    if (!existing || existing.source !== "client" || existing.client_id !== clientId) return notFound("Workout not found");
    if (viewer.kind === "client" && existing.client_id !== viewer.clientId) return json({ error: "You can only edit your own workouts" }, 403);
    await sql(
      `update workouts set name = $2, scheduled_on = $3::date, weekday = $4 where id = $1`,
      [workoutId, name, scheduledOn, studioWeekday(scheduledOn)],
    );
    await sql("delete from workout_exercises where workout_id = $1", [workoutId]);
  } else {
    await sql(
      `insert into workouts (id, program_id, client_id, week_number, day_number, weekday, name, focus, scheduled_on, source)
       values ($1,null,$2,1,1,$3,$4,'Client workout',$5::date,'client')`,
      [workoutId, clientId, studioWeekday(scheduledOn), name, scheduledOn],
    );
  }
  let order = 1;
  for (const raw of exercises) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    const exerciseId = await resolveClientExercise(viewer, item);
    if (!exerciseId) continue;
    const sets = Math.max(1, Math.round(num(item.sets, 3)));
    await sql(
      `insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, rest_seconds)
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [randomUUID(), workoutId, exerciseId, order, sets, str(item.reps, "10") || "10", Math.max(0, Math.round(num(item.rest_seconds, 90)))],
    );
    order += 1;
  }
  if (order === 1) return badRequest("Add at least one exercise");
  const action = str(body.action) || "schedule";
  if (action === "complete") {
    const open = await sqlOne<{ id: string }>(
      "select id from workout_sessions where client_id = $1 and workout_id = $2 and status = 'completed' limit 1",
      [clientId, workoutId],
    );
    if (!open) {
      await sql(
        `insert into workout_sessions (id, client_id, workout_id, started_at, completed_at, status)
         values ($1,$2,$3,(($4::date + time '12:00') at time zone 'America/Los_Angeles'), (($4::date + time '12:00') at time zone 'America/Los_Angeles'), 'completed')`,
        [randomUUID(), clientId, workoutId, scheduledOn],
      );
    }
  }
  return json({ id: workoutId, action });
}

async function deleteClientWorkout(viewer: Viewer, workoutId: string) {
  const workout = await sqlOne<{ id: string; client_id: string; source: string }>(
    "select id, client_id, source from workouts where id = $1",
    [workoutId],
  );
  if (!workout || workout.source !== "client") return notFound("Workout not found");
  const client = await clientInScope(viewer, workout.client_id);
  if (!client) return notFound("Workout not found");
  if (viewer.kind === "client" && viewer.clientId !== workout.client_id) return json({ error: "You can only delete your own workouts" }, 403);
  await sql("delete from set_logs where session_id in (select id from workout_sessions where workout_id = $1)", [workoutId]);
  await sql("delete from workout_sessions where workout_id = $1", [workoutId]);
  await sql("delete from workout_exercises where workout_id = $1", [workoutId]);
  await sql("delete from workouts where id = $1", [workoutId]);
  return json({ ok: true });
}

async function getSchedule(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const start = url.searchParams.get("start") || startOfWeek(studioToday());
  const requested = Number(url.searchParams.get("days") || 7);
  const count = Number.isFinite(requested) ? Math.min(42, Math.max(1, Math.round(requested))) : 7;
  const days = [];
  for (let index = 0; index < count; index++) {
    const date = addDays(start, index);
    days.push({
      date,
      weekday: studioWeekday(date),
      workouts: await scheduledWorkoutsForDate(clientId, date),
      cardio: await cardioForDate(clientId, date),
      habits: await habitsForDate(clientId, date),
      check_ins: await checkInsForDate(clientId, date),
    });
  }
  return json({ start, days, phase_ends_on: await phaseEndForClient(clientId) });
}

async function moveScheduledWorkout(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = viewer.kind === "client" ? viewer.clientId ?? "" : str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const workoutId = str(body.workout_id);
  const fromDate = str(body.from_date);
  const toDate = str(body.to_date);
  if (!workoutId || !/^\d{4}-\d{2}-\d{2}$/.test(fromDate) || !/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
    return badRequest("Choose a workout and a date");
  }
  const scheduled = await scheduledWorkoutsForDate(clientId, fromDate);
  if (!scheduled.some((workout) => String(workout.id) === workoutId)) {
    return badRequest("That workout is not scheduled on the selected day");
  }
  if (fromDate === toDate) return json({ ok: true });
  const existing = await sqlOne<{ id: string; original_on: string }>(
    `select id, original_on from client_workout_moves
     where client_id = $1 and workout_id = $2 and scheduled_on = $3::date`,
    [clientId, workoutId, fromDate],
  );
  const originalOn = existing ? dateOnly(existing.original_on) : fromDate;
  if (originalOn === toDate) {
    await sql("delete from client_workout_moves where client_id = $1 and workout_id = $2 and original_on = $3::date", [
      clientId,
      workoutId,
      originalOn,
    ]);
  } else {
    await sql(
      `insert into client_workout_moves (id, client_id, workout_id, original_on, scheduled_on)
       values ($1,$2,$3,$4::date,$5::date)
       on conflict (client_id, workout_id, original_on)
       do update set scheduled_on = excluded.scheduled_on`,
      [randomUUID(), clientId, workoutId, originalOn, toDate],
    );
  }
  return json({ ok: true });
}

async function removeScheduledItem(viewer: Viewer, body: Record<string, unknown>) {
  if (viewer.kind === "client") return json({ error: "Coach access required" }, 403);
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const kind = str(body.kind);
  const date = str(body.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return badRequest("Choose a date");
  if (kind === "cardio") {
    const id = str(body.id);
    const row = await sqlOne<{ id: string }>(
      "select id from client_cardio_sessions where id = $1 and client_id = $2",
      [id, clientId],
    );
    if (!row) return notFound("Cardio not found");
    await sql("delete from client_cardio_sessions where id = $1", [id]);
    return json({ ok: true });
  }
  const workoutId = str(body.workout_id) || str(body.id);
  const scheduled = await scheduledWorkoutsForDate(clientId, date);
  if (!scheduled.some((workout) => String(workout.id) === workoutId)) {
    return badRequest("That workout is not scheduled on the selected day");
  }
  const move = await sqlOne<{ original_on: string }>(
    `select original_on from client_workout_moves
     where client_id = $1 and workout_id = $2 and scheduled_on = $3::date`,
    [clientId, workoutId, date],
  );
  if (move) {
    await sql("delete from client_workout_moves where client_id = $1 and workout_id = $2 and scheduled_on = $3::date", [
      clientId,
      workoutId,
      date,
    ]);
  }
  const skipDate = move ? dateOnly(move.original_on) : date;
  await sql(
    `insert into client_workout_skips (id, client_id, workout_id, skipped_on)
     values ($1,$2,$3,$4::date)
     on conflict (client_id, workout_id, skipped_on) do nothing`,
    [randomUUID(), clientId, workoutId, skipDate],
  );
  if (move && skipDate !== date) {
    await sql(
      `insert into client_workout_skips (id, client_id, workout_id, skipped_on)
       values ($1,$2,$3,$4::date)
       on conflict (client_id, workout_id, skipped_on) do nothing`,
      [randomUUID(), clientId, workoutId, date],
    );
  }
  return json({ ok: true });
}

function datesInRange(start: string, end: string) {
  const dates: string[] = [];
  for (let date = start; date <= end && dates.length < 366; date = addDays(date, 1)) dates.push(date);
  return dates;
}

async function addCardio(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = viewer.kind === "client" ? viewer.clientId ?? "" : str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const activityChoice = str(body.activity);
  const customName = str(body.custom_name).trim();
  if (!(CARDIO_ACTIVITIES as readonly string[]).includes(activityChoice)) return badRequest("Choose a cardio activity");
  const activity = activityChoice === "Custom" ? customName : activityChoice;
  if (!activity) return badRequest("Name the custom cardio activity");
  const duration = num(body.duration_min);
  if (!(duration > 0)) return badRequest("Duration is required");
  const start = str(body.scheduled_on) || studioToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return badRequest("Choose a date");
  const weekdays = Array.isArray(body.weekdays) ? body.weekdays.map((day) => Number(day)).filter((day) => day >= 1 && day <= 7) : [];
  const end = str(body.end_on) || (weekdays.length ? (await phaseEndForClient(clientId)) || start : start);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(end) || end < start) return badRequest("Choose an end date on or after the start date");
  const dates = weekdays.length
    ? datesInRange(start, end).filter((date) => weekdays.includes(studioWeekday(date)))
    : [start];
  if (dates.length === 0) return badRequest("No dates match those repeat days");
  const seriesId = randomUUID();
  const distanceUnit = str(body.distance_unit) === "km" ? "km" : "mi";
  const distanceRaw = body.distance === undefined ? body.distance_mi : body.distance;
  const distance = distanceRaw === undefined || distanceRaw === null || distanceRaw === "" ? null : num(distanceRaw);
  const distanceMi = distance == null ? null : distanceUnit === "km" ? Math.round(distance * 0.621371 * 100) / 100 : distance;
  const calories = body.calories === undefined || body.calories === null || body.calories === "" ? null : num(body.calories);
  const completed = viewer.kind === "client" && body.completed === true;
  const ids: string[] = [];
  for (const date of dates) {
    const id = randomUUID();
    ids.push(id);
    await sql(
      `insert into client_cardio_sessions
         (id, client_id, series_id, scheduled_on, activity, duration_min, distance_mi, notes, source, calories, distance_unit, completed, actual_duration_min, actual_distance_mi, speed, resistance)
       values ($1,$2,$3,$4::date,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [
        id,
        clientId,
        seriesId,
        date,
        activity,
        duration,
        distanceMi,
        str(body.notes),
        viewer.kind === "client" ? "client" : "coach",
        calories,
        distanceUnit,
        completed,
        completed ? duration : null,
        completed ? distanceMi : null,
        str(body.speed),
        str(body.resistance),
      ],
    );
  }
  return json({ ok: true, count: dates.length, id: ids[0] ?? null });
}

async function cardioInScope(viewer: Viewer, id: string) {
  const row = await sqlOne<Record<string, unknown>>(
    `select s.* from client_cardio_sessions s join clients c on c.id = s.client_id
     where s.id = $1 and c.scope = $2`,
    [id, viewer.scope],
  );
  if (!row) return null;
  if (viewer.kind === "client" && viewer.clientId !== String(row.client_id)) return null;
  return row;
}

async function updateCardio(viewer: Viewer, id: string, body: Record<string, unknown>) {
  const row = await cardioInScope(viewer, id);
  if (!row) return notFound("Cardio not found");
  if (viewer.kind === "client" && String(row.source) === "client") {
    const nextDate = str(body.scheduled_on) || dateOnly(row.scheduled_on);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) return badRequest("Choose a date");
    const distanceUnit = str(body.distance_unit, String(row.distance_unit || "mi")) === "km" ? "km" : "mi";
    const distanceRaw = body.distance === undefined ? body.distance_mi : body.distance;
    const distance = distanceRaw === undefined ? (row.distance_mi == null ? null : Number(row.distance_mi)) : distanceRaw === "" || distanceRaw === null ? null : num(distanceRaw);
    const distanceMi = distance == null ? null : distanceUnit === "km" && body.distance !== undefined ? Math.round(distance * 0.621371 * 100) / 100 : distance;
    await sql(
      `update client_cardio_sessions
       set scheduled_on = $2::date, activity = $3, duration_min = $4, distance_mi = $5, notes = $6,
           calories = $7, distance_unit = $8, completed = $9,
           actual_duration_min = $10, actual_distance_mi = $11
       where id = $1`,
      [
        id,
        nextDate,
        str(body.activity, String(row.activity)) || String(row.activity),
        body.duration_min === undefined ? row.duration_min : num(body.duration_min),
        distanceMi,
        body.notes === undefined ? row.notes : str(body.notes),
        body.calories === undefined ? row.calories : body.calories === "" || body.calories === null ? null : num(body.calories),
        distanceUnit,
        body.completed === undefined ? row.completed : Boolean(body.completed),
        body.completed === true ? (body.duration_min === undefined ? row.duration_min : num(body.duration_min)) : row.actual_duration_min,
        body.completed === true ? distanceMi : row.actual_distance_mi,
      ],
    );
    return json({ ok: true });
  }
  if (viewer.kind === "client") {
    await sql(
      `update client_cardio_sessions
       set actual_duration_min = $2, actual_distance_mi = $3, completed = $4
       where id = $1`,
      [
        id,
        body.actual_duration_min === undefined || body.actual_duration_min === "" ? row.actual_duration_min : num(body.actual_duration_min),
        body.actual_distance_mi === undefined || body.actual_distance_mi === "" ? row.actual_distance_mi : num(body.actual_distance_mi),
        body.completed === undefined ? row.completed : Boolean(body.completed),
      ],
    );
    return json({ ok: true });
  }
  const nextDate = str(body.scheduled_on) || dateOnly(row.scheduled_on);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) return badRequest("Choose a date");
  await sql(
    `update client_cardio_sessions
     set scheduled_on = $2::date,
         activity = $3,
         duration_min = $4,
         distance_mi = $5,
         notes = $6
     where id = $1`,
    [
      id,
      nextDate,
      str(body.activity, String(row.activity)) || String(row.activity),
      body.duration_min === undefined ? row.duration_min : num(body.duration_min),
      body.distance_mi === undefined ? row.distance_mi : body.distance_mi === "" || body.distance_mi === null ? null : num(body.distance_mi),
      body.notes === undefined ? row.notes : str(body.notes),
    ],
  );
  return json({ ok: true });
}

async function deleteCardio(viewer: Viewer, id: string) {
  const row = await cardioInScope(viewer, id);
  if (!row) return notFound("Cardio not found");
  if (viewer.kind === "client" && String(row.source) !== "client") {
    return json({ error: "You can only delete cardio you added" }, 403);
  }
  await sql("delete from client_cardio_sessions where id = $1", [id]);
  return json({ ok: true });
}

async function updatePhaseDays(viewer: Viewer, programId: string, body: Record<string, unknown>) {
  if (viewer.kind === "client") return json({ error: "Coach access required" }, 403);
  const program = await sqlOne<{ id: string; program_kind: string }>(
    "select id, program_kind from programs where id = $1 and scope = $2",
    [programId, viewer.scope],
  );
  if (!program) return notFound("Program not found");
  const phaseId = str(body.phase_id);
  const assignments = Array.isArray(body.assignments) ? body.assignments : [];
  for (const raw of assignments) {
    if (!raw || typeof raw !== "object") continue;
    const row = raw as Record<string, unknown>;
    const dayNumber = num(row.day_number);
    const weekday = num(row.weekday);
    if (dayNumber < 1 || weekday < 1 || weekday > 7) continue;
    await sql(
      "update workouts set weekday = $1 where program_id = $2 and phase_id = $3 and day_number = $4",
      [weekday, programId, phaseId, dayNumber],
    );
  }
  return getProgram(viewer, programId);
}

async function addPhase(viewer: Viewer, programId: string, body: Record<string, unknown>) {
  const program = await sqlOne<{ id: string; current_phase_id: string | null; duration_weeks: number; program_kind: string }>(
    "select id, current_phase_id, duration_weeks, program_kind from programs where id = $1 and scope = $2",
    [programId, viewer.scope],
  );
  if (!program) return notFound("Program not found");
  if (Array.isArray(body.workouts)) return addLoadedPhase(viewer, programId, body);
  const latest = await sqlOne<{ phase_number: number; sort_order: number; duration_weeks: number; id: string }>(
    `select id, phase_number, sort_order, duration_weeks
     from program_phases where program_id = $1
     order by sort_order desc, phase_number desc limit 1`,
    [programId],
  );
  const duration = Math.max(1, num(body.duration_weeks, latest?.duration_weeks ?? 4));
  const phaseNumber = (latest?.phase_number ?? 0) + 1;
  const name = str(body.name) || `Phase ${phaseNumber}`;
  const phaseId = randomUUID();
  await sql(
    `insert into program_phases (id, program_id, name, phase_number, duration_weeks, sort_order, note)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [phaseId, programId, name, phaseNumber, duration, (latest?.sort_order ?? 0) + 1, str(body.note)],
  );

  const sourceWeek = await sqlOne<{ week_number: number }>(
    `select max(week_number) as week_number from workouts where program_id = $1`,
    [programId],
  );
  const startWeek = Number(sourceWeek?.week_number ?? 0);
  const sourceWorkouts = latest
    ? await sql<Record<string, unknown>>(
        `select * from workouts
         where program_id = $1 and phase_id = $2 and week_number = (
           select max(week_number) from workouts where program_id = $1 and phase_id = $2
         )
         order by day_number`,
        [programId, latest.id],
      )
    : [];

  for (let offset = 1; offset <= duration; offset++) {
    const weekNumber = startWeek + offset;
    for (const workout of sourceWorkouts) {
      const workoutId = randomUUID();
      await sql(
        `insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          workoutId,
          programId,
          phaseId,
          weekNumber,
          workout.day_number,
          workout.weekday,
          workout.name,
          workout.focus,
          workout.est_duration_min,
          workout.instruction ?? "",
        ],
      );
      const moves = await sql<Record<string, unknown>>(
        "select * from workout_exercises where workout_id = $1 order by sort_order",
        [workout.id],
      );
      for (const move of moves) {
        await sql(
          `insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, set_plan)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb)`,
          [
            randomUUID(),
            workoutId,
            move.exercise_id,
            move.sort_order,
            move.is_finisher,
            move.sets,
            move.reps,
            move.target_load,
            move.target_rpe,
            move.rest_seconds,
            move.notes,
            move.group_tag,
            JSON.stringify(parseSetPlan(move.set_plan)),
          ],
        );
      }
    }
  }

  await sql("update programs set current_phase_id = $1, duration_weeks = $2 where id = $3", [
    phaseId,
    duration,
    programId,
  ]);
  if (sourceWorkouts.length) {
    await sql("update clients set current_week = $1 where program_id = $2", [startWeek + 1, programId]);
  }
  return getProgram(viewer, programId);
}

async function addLoadedPhase(viewer: Viewer, programId: string, body: Record<string, unknown>) {
  if (viewer.kind === "client") return json({ error: "Coach access required" }, 403);
  const latest = await sqlOne<{ phase_number: number; sort_order: number; duration_weeks: number }>(
    `select phase_number, sort_order, duration_weeks
     from program_phases where program_id = $1
     order by sort_order desc, phase_number desc limit 1`,
    [programId],
  );
  const duration = Math.max(1, num(body.duration_weeks, latest?.duration_weeks ?? 4));
  const phaseNumber = (latest?.phase_number ?? 0) + 1;
  const phaseId = randomUUID();
  await sql(
    `insert into program_phases (id, program_id, name, phase_number, duration_weeks, sort_order, note)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [phaseId, programId, str(body.name) || `Phase ${phaseNumber}`, phaseNumber, duration, (latest?.sort_order ?? 0) + 1, str(body.note)],
  );
  const sourceWeek = await sqlOne<{ week_number: number }>(
    "select max(week_number) as week_number from workouts where program_id = $1",
    [programId],
  );
  const startWeek = Number(sourceWeek?.week_number ?? 0);
  const loaded = Array.isArray(body.workouts) ? body.workouts : [];
  let dayNumber = 0;
  for (const raw of loaded) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    const sourceId = str(item.source_workout_id);
    const source = await sqlOne<Record<string, unknown>>(
      `select w.* from workouts w
       join programs p on p.id = w.program_id
       where w.id = $1 and p.scope = $2`,
      [sourceId, viewer.scope],
    );
    if (!source) continue;
    dayNumber += 1;
    const weekday = Math.min(7, Math.max(1, num(item.weekday, Number(source.weekday) || 1)));
    for (let offset = 1; offset <= duration; offset++) {
      const workoutId = randomUUID();
      await sql(
        `insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          workoutId,
          programId,
          phaseId,
          startWeek + offset,
          dayNumber,
          weekday,
          str(item.name) || String(source.name),
          source.focus ?? "",
          source.est_duration_min ?? null,
          source.instruction ?? "",
        ],
      );
      const moves = await sql<Record<string, unknown>>(
        "select * from workout_exercises where workout_id = $1 order by sort_order",
        [sourceId],
      );
      for (const move of moves) {
        await sql(
          `insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label, set_plan)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb)`,
          [
            randomUUID(),
            workoutId,
            move.exercise_id,
            move.sort_order,
            move.is_finisher,
            move.sets,
            move.reps,
            move.target_load ?? "",
            move.target_rpe ?? "",
            move.rest_seconds,
            move.notes ?? "",
            move.group_tag ?? null,
            move.sets_label ?? "",
            move.rest_label ?? "",
            JSON.stringify(parseSetPlan(move.set_plan)),
          ],
        );
      }
    }
  }
  await sql("update programs set current_phase_id = $1, duration_weeks = $2 where id = $3", [phaseId, duration, programId]);
  if (dayNumber) {
    await sql("update clients set current_week = $1 where program_id = $2", [startWeek + 1, programId]);
  }
  return getProgram(viewer, programId);
}

async function groupWorkoutExercises(viewer: Viewer, workoutId: string, body: Record<string, unknown>) {
  const workout = await workoutInScope(viewer, workoutId);
  if (!workout) return notFound("Workout not found");
  const ids = Array.isArray(body.ids) ? body.ids.map((id) => String(id)) : [];
  if (ids.length < 2) return badRequest("Select at least two exercises to group");
  const kind = str(body.kind, "superset") === "circuit" ? "circuit" : "superset";
  const existing = await sql<{ group_tag: string | null }>(
    "select group_tag from workout_exercises where workout_id = $1",
    [workoutId],
  );
  let next = 1;
  for (const row of existing) {
    const match = String(row.group_tag ?? "").match(/(\d+)\s*$/);
    if (match) next = Math.max(next, Number(match[1]) + 1);
  }
  const tag = `${kind} #${next}`;
  for (const id of ids) {
    await sql(
      "update workout_exercises set group_tag = $1 where id = $2 and workout_id = $3",
      [tag, id, workoutId],
    );
  }
  return getProgram(viewer, String(workout.program_id));
}

async function ungroupWorkoutExercises(viewer: Viewer, workoutId: string, body: Record<string, unknown>) {
  const workout = await workoutInScope(viewer, workoutId);
  if (!workout) return notFound("Workout not found");
  const ids = Array.isArray(body.ids) ? body.ids.map((id) => String(id)) : [];
  if (!ids.length) return badRequest("Select exercises to ungroup");
  for (const id of ids) {
    await sql(
      "update workout_exercises set group_tag = null where id = $1 and workout_id = $2",
      [id, workoutId],
    );
  }
  return getProgram(viewer, String(workout.program_id));
}

async function getProgression(viewer: Viewer, workoutId: string) {
  const workout = await workoutInScope(viewer, workoutId);
  if (!workout) return notFound("Workout not found");
  const phase = workout.phase_id
    ? await sqlOne<{ id: string; name: string; duration_weeks: number }>(
        "select id, name, duration_weeks from program_phases where id = $1",
        [workout.phase_id],
      )
    : null;
  const siblings = await sql<Record<string, unknown>>(
    `select * from workouts
     where program_id = $1 and day_number = $2 and ($3::uuid is null or phase_id = $3)
     order by week_number`,
    [workout.program_id, workout.day_number, workout.phase_id ?? null],
  );
  const weeks = siblings.map((row) => Number(row.week_number));
  const byWeek = new Map<number, Record<string, unknown>[]>();
  for (const sibling of siblings) {
    const moves = await sql<Record<string, unknown>>(
      `select we.*, e.name as exercise_name
       from workout_exercises we
       join exercises e on e.id = we.exercise_id
       where we.workout_id = $1
       order by we.sort_order`,
      [sibling.id],
    );
    byWeek.set(Number(sibling.week_number), moves);
  }
  const template = byWeek.get(Number(workout.week_number)) ?? [];
  const rows = template.map((move) => {
    const cells: Record<string, unknown> = {};
    for (const week of weeks) {
      const match = (byWeek.get(week) ?? []).find((row) => Number(row.sort_order) === Number(move.sort_order));
      cells[String(week)] = match
        ? {
            id: match.id,
            sets: match.sets,
            reps: match.reps,
            rest_seconds: match.rest_seconds,
          }
        : null;
    }
    return {
      sort_order: move.sort_order,
      exercise_name: move.exercise_name,
      group_tag: move.group_tag,
      cells,
    };
  });
  return json({
    workout: { id: workout.id, name: workout.name, week_number: workout.week_number, day_number: workout.day_number },
    phase,
    weeks,
    rows,
  });
}

async function recordSubstitutePick(
  clientId: string,
  originalExerciseId: string | null,
  originalExerciseName: string,
  substituteExerciseId: string | null,
  substituteExerciseName: string,
) {
  await sql(
    `insert into exercise_substitute_picks (
        id, client_id, original_exercise_id, original_exercise_name,
        substitute_exercise_id, substitute_exercise_name
     ) values ($1,$2,$3,$4,$5,$6)`,
    [randomUUID(), clientId, originalExerciseId, originalExerciseName, substituteExerciseId, substituteExerciseName],
  );
}

async function listRecentSubstitutes(viewer: Viewer, url: URL) {
  const clientId = viewer.kind === "client" ? viewer.clientId : str(url.searchParams.get("client_id"));
  if (!clientId) return json({ error: "Choose a client to see recent substitutes" }, 403);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const originalId = str(url.searchParams.get("original_exercise_id"));
  const originalName = str(url.searchParams.get("original_exercise_name"));
  if (!originalId && !originalName) return badRequest("Choose the original exercise");
  const uuidOk = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(originalId);
  const rows = await sql<{
    substitute_exercise_id: string | null;
    substitute_exercise_name: string;
    created_at: string;
    muscle_group: string | null;
    equipment: string | null;
    cues: string | null;
    video_url: string | null;
    media_id: string | null;
  }>(
    `select
        picks.substitute_exercise_id,
        picks.substitute_exercise_name,
        picks.created_at,
        e.muscle_group,
        e.equipment,
        e.cues,
        e.video_url,
        e.media_id
     from (
       select pick.substitute_exercise_id, pick.substitute_exercise_name, pick.created_at
       from exercise_substitute_picks pick
       join clients c on c.id = pick.client_id
       where pick.client_id = $1 and c.scope = $2
         and (
           ($3 <> '' and pick.original_exercise_id::text = $3)
           or ($4 <> '' and lower(pick.original_exercise_name) = lower($4))
         )
       union all
       select sub.substitute_exercise_id, sub.substitute_exercise_name, sub.created_at
       from session_exercise_substitutions sub
       join workout_sessions s on s.id = sub.session_id
       join clients c on c.id = s.client_id
       where s.client_id = $1 and c.scope = $2
         and (
           ($3 <> '' and sub.original_exercise_id::text = $3)
           or ($4 <> '' and lower(sub.original_exercise_name) = lower($4))
         )
       union all
       select sub.substitute_exercise_id, sub.substitute_exercise_name, sub.created_at
       from workout_preview_substitutions sub
       join clients c on c.id = sub.client_id
       where sub.client_id = $1 and c.scope = $2
         and (
           ($3 <> '' and sub.original_exercise_id::text = $3)
           or ($4 <> '' and lower(sub.original_exercise_name) = lower($4))
         )
     ) picks
     left join exercises e on e.id = picks.substitute_exercise_id
     order by picks.created_at desc
     limit 40`,
    [clientId, viewer.scope, uuidOk ? originalId : "", originalName],
  );
  const seen = new Set<string>();
  const recent: Record<string, unknown>[] = [];
  for (const row of rows) {
    const key = row.substitute_exercise_id || `custom:${row.substitute_exercise_name.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    recent.push({
      id: row.substitute_exercise_id,
      name: row.substitute_exercise_name,
      muscle_group: row.muscle_group ?? "",
      equipment: row.equipment ?? "",
      cues: row.cues ?? "",
      video_url: row.video_url,
      media_id: row.media_id,
    });
    if (recent.length >= 8) break;
  }
  return json(recent);
}

async function listExercises(viewer: Viewer, url: URL) {
  const q = url.searchParams.get("q")?.trim() ?? "";
  const muscle = url.searchParams.get("muscle")?.trim() ?? "";
  const limitRaw = Number(url.searchParams.get("limit") || 0);
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(80, Math.round(limitRaw)) : 0;
  const params: unknown[] = [viewer.scope];
  let where = "scope = $1";
  if (q) {
    params.push(`%${q}%`);
    where += ` and (name ilike $${params.length} or cues ilike $${params.length} or equipment ilike $${params.length})`;
  }
  if (muscle) {
    params.push(`%${muscle}%`);
    where += ` and muscle_group ilike $${params.length}`;
  }
  if (limit) params.push(limit);
  return json(await sql(
    `select id, name, muscle_group, equipment, cues, video_url, media_id
     from exercises where ${where} order by name${limit ? ` limit $${params.length}` : ""}`,
    params,
  ));
}

async function createExercise(viewer: Viewer, body: Record<string, unknown>) {
  const name = str(body.name);
  if (!name) return badRequest("Exercise name is required");
  const mediaId = await studioVideoId(viewer, body.media_id);
  if (mediaId instanceof Response) return mediaId;
  const id = randomUUID();
  await sql(
    `insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url, media_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      id,
      viewer.scope,
      name,
      str(body.muscle_group, "Full body") || "Full body",
      str(body.equipment, "Bodyweight") || "Bodyweight",
      str(body.cues),
      safeVideoUrl(body.video_url),
      mediaId,
    ],
  );
  return json(await sqlOne("select * from exercises where id = $1", [id]), 201);
}

async function updateExercise(viewer: Viewer, id: string, body: Record<string, unknown>) {
  const exercise = await sqlOne("select id from exercises where id = $1 and scope = $2", [
    id,
    viewer.scope,
  ]);
  if (!exercise) return notFound("Exercise not found");
  let mediaPatch = "";
  if (body.media_id === null) mediaPatch = "none";
  else if (str(body.media_id)) {
    const mediaId = await studioVideoId(viewer, body.media_id);
    if (mediaId instanceof Response) return mediaId;
    mediaPatch = mediaId ?? "";
  }
  await sql(
    `update exercises set
       name = coalesce(nullif($1, ''), name),
       muscle_group = coalesce(nullif($2, ''), muscle_group),
       equipment = coalesce(nullif($3, ''), equipment),
       cues = coalesce($4, cues),
       video_url = case when $5 = '__clear__' then null when $5 = '' then video_url else $5 end,
       media_id = case when $6 = '' then media_id when $6 = 'none' then null else $6::uuid end
     where id = $7`,
    [
      str(body.name),
      str(body.muscle_group),
      str(body.equipment),
      typeof body.cues === "string" ? body.cues : null,
      body.video_url === null ? "__clear__" : safeVideoUrl(body.video_url) ?? "",
      mediaPatch,
      id,
    ],
  );
  return json(await sqlOne("select * from exercises where id = $1", [id]));
}

async function deleteExercise(viewer: Viewer, id: string) {
  const exercise = await sqlOne("select id from exercises where id = $1 and scope = $2", [
    id,
    viewer.scope,
  ]);
  if (!exercise) return notFound("Exercise not found");
  const used = await sqlOne("select id from workout_exercises where exercise_id = $1 limit 1", [id]);
  if (used) return badRequest("This exercise is used in a program. Remove it from workouts first.");
  await sql("delete from exercises where id = $1", [id]);
  return json({ ok: true });
}

async function resolveClientId(viewer: Viewer, url: URL, body?: Record<string, unknown>) {
  if (viewer.kind === "client" && viewer.clientId) return viewer.clientId;
  const prefs = await ensurePrefs(viewer);
  const requested = url.searchParams.get("clientId") || str(body?.client_id) || prefs.active_client_id;
  if (!requested) return null;
  const client = await clientInScope(viewer, requested);
  return client ? requested : null;
}

async function getToday(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const today = studioToday();
  const weekday = studioWeekday(today);
  const client = await sqlOne<Record<string, unknown>>(
    `select c.*, co.name as coach_name, p.name as program_name, p.days_per_week
     from clients c
     left join coaches co on co.id = c.coach_id
     left join programs p on p.id = c.program_id
     where c.id = $1`,
    [clientId],
  );
  const workouts = await scheduledWorkoutsForDate(clientId, today);
  const workout = workouts.find((item) => item.source !== "client") ?? null;
  const clientWorkouts = workouts.filter((item) => item.source === "client");
  const habits = await habitsForDate(clientId, today);
  const cardio = await cardioForDate(clientId, today);
  const nutrition = await sqlOne<Record<string, number>>(
    `select coalesce(sum(calories),0) as calories, coalesce(sum(protein),0) as protein,
            coalesce(sum(carbs),0) as carbs, coalesce(sum(fats),0) as fats,
            coalesce(sum(fiber),0) as fiber, coalesce(sum(sodium_mg),0) as sodium_mg,
            coalesce(sum(sugar),0) as sugar, coalesce(sum(saturated_fat),0) as saturated_fat,
            coalesce(sum(cholesterol_mg),0) as cholesterol_mg, coalesce(sum(potassium_mg),0) as potassium_mg,
            coalesce(sum(calcium_mg),0) as calcium_mg, coalesce(sum(iron_mg),0) as iron_mg,
            coalesce(sum(vitamin_d_mcg),0) as vitamin_d_mcg
     from nutrition_logs where client_id = $1 and logged_on = $2::date`,
    [clientId, today],
  );
  const streak = await habitStreak(clientId, today);
  const session = workout
    ? await sqlOne(
        `select * from workout_sessions
         where client_id = $1 and workout_id = $2
         order by started_at desc limit 1`,
        [clientId, workout.id],
      )
    : null;
  const weekStart = startOfWeek(today);
  const weekSessions = await sql(
    `select started_at::date as day, status from workout_sessions
     where client_id = $1 and started_at::date >= $2::date`,
    [clientId, weekStart],
  );
  const dayTarget = await dayTargetFor(clientId, today);
  if (client && dayTarget) {
    client.calorie_target = dayTarget.calorie_target;
    client.protein_target = dayTarget.protein_target;
    client.carb_target = dayTarget.carb_target;
    client.fat_target = dayTarget.fat_target;
  }
  return json({
    today,
    weekday,
    day_target: dayTarget,
    client,
    workout,
    workouts,
    client_workouts: clientWorkouts,
    session,
    habits,
    cardio,
    check_ins: await checkInsForDate(clientId, today),
    nutrition,
    streak,
    weekSessions,
    calendarLabel: client?.program_id
      ? (
          await sqlOne<{ label: string }>(
            "select label from program_calendar where program_id = $1 and weekday = $2",
            [client.program_id, weekday],
          )
        )?.label || ""
      : "",
    restDay: Boolean(client?.program_id) && workouts.length === 0,
    optionalSaturday:
      weekday === 6
        ? (
            await sqlOne<{ optional_saturday: string }>(
              "select optional_saturday from programs where id = $1",
              [client?.program_id ?? null],
            )
          )?.optional_saturday || ""
        : "",
  });
}

async function habitStreak(clientId: string, today: string) {
  let streak = 0;
  for (let i = 0; i < 28; i++) {
    const day = addDays(today, -i);
    const row = await sqlOne<{ n: string }>(
      `select count(*)::text as n from habit_logs where client_id = $1 and logged_on = $2::date and completed = true`,
      [clientId, day],
    );
    if (Number(row?.n ?? 0) === 0) {
      if (i === 0) continue;
      break;
    }
    streak += 1;
  }
  return streak;
}

async function loadCheckInSeries(clientId: string) {
  const series = await sql<CheckInSeries>(
    `select id, client_id, title, instructions, starts_on, ends_on, occurrence_count, repeat_mode, weekdays, interval_days
     from check_in_series where client_id = $1 order by starts_on, title`,
    [clientId],
  );
  const exceptions = series.length
    ? await sql<CheckInException>(
        `select series_id, original_on, scheduled_on from check_in_exceptions where series_id = any($1::uuid[])`,
        [series.map((row) => row.id)],
      )
    : [];
  const cuts = series.length
    ? await sql<CheckInFutureCut>(
        `select series_id, weekday, cut_on from check_in_future_cuts where series_id = any($1::uuid[])`,
        [series.map((row) => row.id)],
      )
    : [];
  return {
    series: series.map((row) => ({
      ...row,
      starts_on: dateOnly(row.starts_on),
      ends_on: row.ends_on ? dateOnly(row.ends_on) : null,
    })),
    exceptions: exceptions.map((row) => ({
      ...row,
      original_on: dateOnly(row.original_on),
      scheduled_on: row.scheduled_on ? dateOnly(row.scheduled_on) : null,
    })),
    cuts: cuts.map((row) => ({
      ...row,
      weekday: row.weekday == null ? null : Number(row.weekday),
      cut_on: dateOnly(row.cut_on),
    })),
  };
}

async function measurementStatus(clientId: string, date: string) {
  const row = await sqlOne<Record<string, unknown>>(
    `select weight, body_fat_pct, chest_in, waist_in, belly_button_in, under_belly_button_in, hips_in, upper_thigh_in
     from body_stats where client_id = $1 and logged_on = $2::date
     order by id desc limit 1`,
    [clientId, date],
  );
  const weightLogged = row?.weight !== null && row?.weight !== undefined && row?.weight !== "";
  const measurementsLogged = Boolean(
    row &&
      ["body_fat_pct", "chest_in", "waist_in", "belly_button_in", "under_belly_button_in", "hips_in", "upper_thigh_in"].some(
        (key) => row[key] !== null && row[key] !== undefined && row[key] !== "",
      ),
  );
  return { weight_logged: Boolean(weightLogged), measurements_logged: measurementsLogged };
}

async function checkInsForDate(clientId: string, date: string) {
  const { series, exceptions, cuts } = await loadCheckInSeries(clientId);
  const instances = checkInInstancesOn(series, exceptions, date, cuts);
  const status = await measurementStatus(clientId, date);
  const result = [];
  for (const instance of instances) {
    const submission = await sqlOne<{ id: string }>(
      `select id from check_in_submissions
       where client_id = $1 and series_id = $2 and scheduled_on = $3::date`,
      [clientId, instance.series.id, instance.scheduled_on],
    );
    result.push({
      series_id: instance.series.id,
      title: instance.series.title,
      instructions: instance.series.instructions,
      original_on: instance.original_on,
      scheduled_on: instance.scheduled_on,
      repeat_mode: instance.series.repeat_mode,
      future_count: futureCheckInCount(
        instance.series,
        exceptions,
        cuts,
        instance.original_on,
        instance.series.repeat_mode === "weekly" || instance.series.repeat_mode === "biweekly",
      ),
      form_submitted: Boolean(submission),
      submission_id: submission?.id ?? null,
      completed: Boolean(submission),
      ...status,
    });
  }
  return result;
}

async function listTrainerCheckInCalendar(viewer: Viewer, url: URL) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  const start = url.searchParams.get("start") || studioToday();
  const days = Math.max(1, Math.min(42, Math.round(num(url.searchParams.get("days"), 42))));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return badRequest("Choose a calendar start date");
  const filter = trainerFilterClause(viewer, url, 2);
  const clients = await sql<{ id: string; name: string; assigned_trainer_id: string | null }>(
    `select c.id, c.name, c.assigned_trainer_id
     from clients c
     where c.scope = $1
     ${filter.sql}
     order by c.name`,
    [viewer.scope, ...filter.params],
  );
  const dates = Array.from({ length: days }, (_, index) => addDays(start, index));
  const byDate = new Map(dates.map((date) => [date, [] as Record<string, unknown>[]]));
  for (const client of clients) {
    const { series, exceptions, cuts } = await loadCheckInSeries(client.id);
    for (const date of dates) {
      const instances = checkInInstancesOn(series, exceptions, date, cuts);
      for (const instance of instances) {
        const submission = await sqlOne<{ id: string }>(
          `select id from check_in_submissions
           where client_id = $1 and series_id = $2 and scheduled_on = $3::date`,
          [client.id, instance.series.id, instance.scheduled_on],
        );
        byDate.get(date)?.push({
          series_id: instance.series.id,
          client_id: client.id,
          client_name: client.name,
          title: instance.series.title,
          original_on: instance.original_on,
          scheduled_on: instance.scheduled_on,
          repeat_mode: instance.series.repeat_mode,
          trainer_done: Boolean((await sqlOne<{ done: boolean }>(
            "select done from check_in_reviews where series_id = $1 and scheduled_on = $2::date",
            [instance.series.id, instance.scheduled_on],
          ))?.done),
          trainer_notes: (await sqlOne<{ notes: string }>(
            "select notes from check_in_reviews where series_id = $1 and scheduled_on = $2::date",
            [instance.series.id, instance.scheduled_on],
          ))?.notes ?? "",
          future_count: futureCheckInCount(
            instance.series,
            exceptions,
            cuts,
            instance.original_on,
            instance.series.repeat_mode === "weekly" || instance.series.repeat_mode === "biweekly",
          ),
          completed: Boolean(submission),
        });
      }
    }
  }
  return json({
    today: studioToday(),
    clients: clients.map((client) => ({ id: client.id, name: client.name })),
    days: dates.map((date) => ({ date, check_ins: byDate.get(date) ?? [] })),
  });
}

async function listCheckIns(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const date = url.searchParams.get("date");
  if (date) return json(await checkInsForDate(clientId, date));
  const { series } = await loadCheckInSeries(clientId);
  return json(series);
}

function readCheckInSeriesBody(body: Record<string, unknown>) {
  const title = str(body.title, "Accountability Check-In").slice(0, 120) || "Accountability Check-In";
  const instructions =
    str(body.instructions).slice(0, 1000) ||
    "It's time for your accountability check-in! Please input your measurements and weight, and fill out your check-in form.";
  const startsOn = str(body.starts_on) || studioToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startsOn)) return { error: badRequest("Choose a start date") };
  const endsOn = str(body.ends_on);
  if (endsOn && (!/^\d{4}-\d{2}-\d{2}$/.test(endsOn) || endsOn < startsOn)) {
    return { error: badRequest("End date must be on or after the start date") };
  }
  const repeatMode = str(body.repeat_mode, "once") || "once";
  if (!["once", "weekly", "biweekly", "monthly", "interval"].includes(repeatMode)) {
    return { error: badRequest("Choose a repeat option") };
  }
  const weekdays = Array.isArray(body.weekdays)
    ? body.weekdays.map((day) => Number(day)).filter((day) => day >= 1 && day <= 7)
    : [];
  if ((repeatMode === "weekly" || repeatMode === "biweekly") && weekdays.length === 0) {
    weekdays.push(studioWeekday(startsOn));
  }
  if (repeatMode === "weekly" && weekdays.length === 0) return { error: badRequest("Choose at least one weekday") };
  const intervalDays = repeatMode === "interval" ? Math.max(2, Math.round(num(body.interval_days, 7))) : null;
  const occurrenceCount = body.occurrence_count === undefined || body.occurrence_count === "" || body.occurrence_count === null
    ? null
    : Math.max(1, Math.round(num(body.occurrence_count, 1)));
  return { title, instructions, startsOn, endsOn, repeatMode, weekdays, intervalDays, occurrenceCount };
}

async function createCheckInSeries(viewer: Viewer, body: Record<string, unknown>) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const parsed = readCheckInSeriesBody(body);
  if ("error" in parsed) return parsed.error;
  const id = randomUUID();
  await sql(
    `insert into check_in_series (id, client_id, title, instructions, starts_on, ends_on, occurrence_count, repeat_mode, weekdays, interval_days)
     values ($1,$2,$3,$4,$5::date,$6::date,$7,$8,$9,$10)`,
    [
      id,
      clientId,
      parsed.title,
      parsed.instructions,
      parsed.startsOn,
      parsed.endsOn || null,
      parsed.occurrenceCount,
      parsed.repeatMode,
      parsed.weekdays.length ? parsed.weekdays : null,
      parsed.intervalDays,
    ],
  );
  return json({ id }, 201);
}

async function seriesInScope(viewer: Viewer, seriesId: string) {
  const row = await sqlOne<CheckInSeries & { client_id: string }>(
    `select s.* from check_in_series s join clients c on c.id = s.client_id
     where s.id = $1 and c.scope = $2`,
    [seriesId, viewer.scope],
  );
  if (!row) return null;
  const client = await clientInScope(viewer, row.client_id);
  if (!client) return null;
  return row;
}

async function updateCheckInSeries(viewer: Viewer, seriesId: string, body: Record<string, unknown>) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  const row = await seriesInScope(viewer, seriesId);
  if (!row) return notFound("Check-in not found");
  const parsed = readCheckInSeriesBody({ ...row, ...body, starts_on: body.starts_on ?? dateOnly(row.starts_on) });
  if ("error" in parsed) return parsed.error;
  await sql(
    `update check_in_series set
       title = $2, instructions = $3, starts_on = $4::date, ends_on = $5::date, occurrence_count = $6,
       repeat_mode = $7, weekdays = $8, interval_days = $9
     where id = $1`,
    [
      seriesId,
      parsed.title,
      parsed.instructions,
      parsed.startsOn,
      parsed.endsOn || null,
      parsed.occurrenceCount,
      parsed.repeatMode,
      parsed.weekdays.length ? parsed.weekdays : null,
      parsed.intervalDays,
    ],
  );
  return json({ ok: true });
}

async function deleteCheckInSeries(viewer: Viewer, seriesId: string) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  const row = await seriesInScope(viewer, seriesId);
  if (!row) return notFound("Check-in not found");
  await sql("delete from check_in_series where id = $1", [seriesId]);
  return json({ ok: true });
}

async function updateCheckInInstance(viewer: Viewer, seriesId: string, body: Record<string, unknown>) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  const row = await seriesInScope(viewer, seriesId);
  if (!row) return notFound("Check-in not found");
  const originalOn = str(body.original_on);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(originalOn)) return badRequest("Choose the check-in date");
  const action = str(body.action);
  if (action === "delete") {
    await sql(
      `insert into check_in_exceptions (id, series_id, original_on, scheduled_on)
       values ($1,$2,$3::date,null)
       on conflict (series_id, original_on) do update set scheduled_on = null`,
      [randomUUID(), seriesId, originalOn],
    );
    if (str(body.scope) === "future" && String(row.repeat_mode || "once") !== "once") {
      const weekday =
        row.repeat_mode === "weekly" || row.repeat_mode === "biweekly" ? studioWeekday(originalOn) : null;
      await sql(
        `delete from check_in_future_cuts
         where series_id = $1 and coalesce(weekday, 0) = coalesce($2::int, 0)`,
        [seriesId, weekday],
      );
      await sql(
        `insert into check_in_future_cuts (id, series_id, weekday, cut_on)
         values ($1,$2,$3,$4::date)`,
        [randomUUID(), seriesId, weekday, originalOn],
      );
    }
    return json({ ok: true });
  }
  const scheduledOn = str(body.scheduled_on);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledOn)) return badRequest("Choose a new date");
  await sql(
    `insert into check_in_exceptions (id, series_id, original_on, scheduled_on)
     values ($1,$2,$3::date,$4::date)
     on conflict (series_id, original_on) do update set scheduled_on = excluded.scheduled_on`,
    [randomUUID(), seriesId, originalOn, scheduledOn],
  );
  return json({ ok: true });
}

async function listCheckInSubmissions(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const rows = await sql<Record<string, unknown>>(
    `select s.*, c.title
     from check_in_submissions s
     left join check_in_series c on c.id = s.series_id
     where s.client_id = $1
     order by s.scheduled_on desc, s.created_at desc`,
    [clientId],
  );
  return json(
    rows.map((row) => ({
      ...row,
      scheduled_on: dateOnly(row.scheduled_on),
      submitted_on: dateOnly(row.submitted_on),
    })),
  );
}

function rating(value: unknown) {
  const n = Math.round(num(value));
  return n >= 1 && n <= 5 ? n : 0;
}

async function submitCheckIn(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = viewer.kind === "client" ? viewer.clientId ?? "" : str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  if (viewer.kind === "client" && viewer.clientId !== clientId) {
    return json({ error: "You can only submit your own check-in" }, 403);
  }
  const seriesId = str(body.series_id) || null;
  const scheduledOn = str(body.scheduled_on) || str(body.submitted_on) || studioToday();
  const submittedOn = str(body.submitted_on) || studioToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledOn) || !/^\d{4}-\d{2}-\d{2}$/.test(submittedOn)) {
    return badRequest("Choose a check-in date");
  }
  if (viewer.kind === "client" && !seriesId) return badRequest("Choose a scheduled check-in");
  if (seriesId) {
    const series = await seriesInScope(viewer, seriesId);
    if (!series || series.client_id !== clientId) return notFound("Check-in not found");
  }
  if (viewer.kind === "client") {
    const due = await checkInsForDate(clientId, scheduledOn);
    if (!due.some((item) => String(item.series_id) === seriesId)) {
      return badRequest("No check-in is scheduled for that day");
    }
  }
  const ratings = {
    energy: rating(body.energy),
    sleep_quality: rating(body.sleep_quality),
    stress_level: rating(body.stress_level),
    workout_consistency: rating(body.workout_consistency),
    nutrition_adherence: rating(body.nutrition_adherence),
  };
  if (Object.values(ratings).some((value) => !value)) return badRequest("Rate each check-in item from 1 to 5");
  const existing = await sqlOne<{ id: string }>(
    `select id from check_in_submissions
     where client_id = $1 and scheduled_on = $2::date and series_id is not distinct from $3`,
    [clientId, scheduledOn, seriesId],
  );
  const values = [
    submittedOn,
    ratings.energy,
    ratings.sleep_quality,
    ratings.stress_level,
    ratings.workout_consistency,
    ratings.nutrition_adherence,
    str(body.wins).slice(0, 2000),
    str(body.challenges).slice(0, 2000),
    str(body.recovery).slice(0, 2000),
    str(body.focus).slice(0, 2000),
  ];
  if (existing) {
    await sql(
      `update check_in_submissions set
         submitted_on = $2::date, energy = $3, sleep_quality = $4, stress_level = $5,
         workout_consistency = $6, nutrition_adherence = $7, wins = $8, challenges = $9, recovery = $10, focus = $11
       where id = $1`,
      [existing.id, ...values],
    );
    if (viewer.kind === "client") {
      await notifyTrainersOfClientLog(clientId, "check_in", { loggedOn: submittedOn, submissionId: existing.id });
    }
    return json({ id: existing.id, completed: true });
  }
  const id = randomUUID();
  await sql(
    `insert into check_in_submissions (
       id, client_id, series_id, scheduled_on, submitted_on, energy, sleep_quality, stress_level,
       workout_consistency, nutrition_adherence, wins, challenges, recovery, focus
     ) values ($1,$2,$3,$4::date,$5::date,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
    [id, clientId, seriesId, scheduledOn, ...values],
  );
  if (viewer.kind === "client") {
    await notifyTrainersOfClientLog(clientId, "check_in", { loggedOn: submittedOn, submissionId: id });
  }
  return json({ id, completed: true }, 201);
}

async function listHabits(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const rows = await sql<Record<string, unknown>>(
    "select * from habits where client_id = $1 order by sort_order",
    [clientId],
  );
  return json(
    rows.map((habit) => ({
      ...habit,
      starts_on: habit.starts_on ? dateOnly(habit.starts_on) : null,
      ends_on: habit.ends_on ? dateOnly(habit.ends_on) : null,
    })),
  );
}

async function addHabit(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = viewer.kind === "client" ? viewer.clientId ?? "" : str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const name = str(body.name);
  if (!name) return badRequest("Habit name is required");
  if (viewer.kind === "trainer") await rememberHabit(viewer.scope, name, str(body.target), str(body.notes));
  const repeatMode = str(body.repeat_mode) || (viewer.kind === "client" ? "daily" : "");
  const allowed = new Set(["once", "daily", "weekdays", "interval"]);
  if (repeatMode && !allowed.has(repeatMode)) return badRequest("Choose a repeat option");
  const startsOn = str(body.starts_on) || studioToday();
  if (repeatMode && !/^\d{4}-\d{2}-\d{2}$/.test(startsOn)) return badRequest("Choose a start date");
  const endsOn = str(body.ends_on);
  if (endsOn && (!/^\d{4}-\d{2}-\d{2}$/.test(endsOn) || endsOn < startsOn)) {
    return badRequest("End date must be on or after the start date");
  }
  const weekdays = Array.isArray(body.weekdays) ? body.weekdays.map((day) => Number(day)).filter((day) => day >= 1 && day <= 7) : [];
  if (repeatMode === "weekdays" && weekdays.length === 0) return badRequest("Choose at least one weekday");
  const intervalDays = repeatMode === "interval" ? Math.max(1, Math.round(num(body.interval_days, 2))) : null;
  const max = await sqlOne<{ n: number }>("select coalesce(max(sort_order), 0) as n from habits where client_id = $1", [
    clientId,
  ]);
  await sql(
    `insert into habits (id, client_id, name, sort_order, notes, target, starts_on, ends_on, repeat_mode, weekdays, interval_days)
     values ($1,$2,$3,$4,$5,$6,$7::date,$8::date,$9,$10,$11)`,
    [
      randomUUID(),
      clientId,
      name,
      Number(max?.n ?? 0) + 1,
      str(body.notes),
      str(body.target),
      repeatMode ? startsOn : null,
      endsOn || null,
      repeatMode || null,
      weekdays.length ? weekdays : null,
      intervalDays,
    ],
  );
  return json({ ok: true });
}

async function toggleHabit(viewer: Viewer, body: Record<string, unknown>) {
  const habitId = str(body.habit_id);
  const today = str(body.logged_on) || studioToday();
  const habit = await sqlOne<Record<string, unknown>>(
    `select h.* from habits h join clients c on c.id = h.client_id
     where h.id = $1 and c.scope = $2`,
    [habitId, viewer.scope],
  );
  if (!habit) return notFound("Habit not found");
  if (viewer.kind === "client" && viewer.clientId !== String(habit.client_id)) return notFound("Habit not found");
  const existing = await sqlOne<{ id: string; completed: boolean }>(
    "select id, completed from habit_logs where habit_id = $1 and logged_on = $2::date",
    [habitId, today],
  );
  if (existing) {
    await sql("update habit_logs set completed = $1 where id = $2", [!existing.completed, existing.id]);
  } else {
    await sql(
      "insert into habit_logs (id, habit_id, client_id, logged_on, completed) values ($1,$2,$3,$4,true)",
      [randomUUID(), habitId, habit.client_id, today],
    );
  }
  return json({ ok: true });
}

async function listSessions(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const rows = await sql<Record<string, unknown>>(
    `select s.id, s.workout_id, s.status, s.started_at, s.completed_at, w.name as workout_name, w.source
     from workout_sessions s
     join workouts w on w.id = s.workout_id
     where s.client_id = $1
     order by s.started_at desc
     limit 30`,
    [clientId],
  );
  const sessions = await withSessionSubstitutions(rows);
  const cardio = await sql<Record<string, unknown>>(
    `select id, activity, scheduled_on, duration_min, completed, source, created_at
     from client_cardio_sessions
     where client_id = $1 and source = 'client'
     order by scheduled_on desc, created_at desc
     limit 30`,
    [clientId],
  );
  return json([
    ...sessions.map((row) => ({ ...row, kind: "strength" })),
    ...cardio.map((row) => ({
      id: row.id,
      workout_id: null,
      workout_name: row.activity,
      status: row.completed ? "completed" : "scheduled",
      started_at: row.scheduled_on,
      kind: "cardio",
      source: "client",
    })),
  ].sort((left, right) =>
    String((right as { started_at?: unknown }).started_at ?? "").localeCompare(
      String((left as { started_at?: unknown }).started_at ?? ""),
    ),
  ));
}

async function startSession(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id);
  const workoutId = str(body.workout_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const workout = await workoutInScope(viewer, workoutId);
  if (!workout) return notFound("Workout not found");
  if (!(await workoutAvailableToClient(workout, client))) return notFound("Workout not found");
  const open = await activeSession(clientId);
  if (open && open.workout_id !== workoutId) {
    return json({
      error: `Finish or end ${open.workout_name} before starting another workout.`,
      active_session_id: open.id,
      active_workout_id: open.workout_id,
      active_workout_name: open.workout_name,
    }, 409);
  }
  const existing = await sqlOne<Record<string, unknown>>(
    `select * from workout_sessions
     where client_id = $1 and workout_id = $2 and status = 'in_progress'
     order by started_at desc
     limit 1`,
    [clientId, workoutId],
  );
  if (existing) return getSession(viewer, String(existing.id));
  const previousNote = await sqlOne<{ notes: string }>(
    `select notes from workout_sessions
     where client_id = $1 and workout_id = $2 and btrim(notes) <> ''
     order by coalesce(completed_at, started_at) desc
     limit 1`,
    [clientId, workoutId],
  );
  const id = randomUUID();
  await sql(
    "insert into workout_sessions (id, client_id, workout_id, status, notes, notes_notified) values ($1,$2,$3,'in_progress',$4,$4)",
    [id, clientId, workoutId, previousNote?.notes ?? ""],
  );
  await applyPreviewSubstitutions(clientId, workoutId, id);
  return getSession(viewer, id);
}

async function applyPreviewSubstitutions(clientId: string, workoutId: string, sessionId: string) {
  const pending = await sql<Record<string, unknown>>(
    `select * from workout_preview_substitutions where client_id = $1 and workout_id = $2`,
    [clientId, workoutId],
  );
  for (const swap of pending) {
    await sql(
      `insert into session_exercise_substitutions (
          id, session_id, workout_exercise_id, original_exercise_id, original_exercise_name,
          substitute_exercise_id, substitute_exercise_name, scope
       ) values ($1,$2,$3,$4,$5,$6,$7,$8)
       on conflict (session_id, workout_exercise_id)
       do update set
         substitute_exercise_id = excluded.substitute_exercise_id,
         substitute_exercise_name = excluded.substitute_exercise_name,
         scope = excluded.scope`,
      [
        randomUUID(),
        sessionId,
        swap.workout_exercise_id,
        swap.original_exercise_id,
        swap.original_exercise_name,
        swap.substitute_exercise_id,
        swap.substitute_exercise_name,
        swap.scope === "program" ? "program" : "today",
      ],
    );
  }
  if (pending.length) {
    await sql(
      "delete from workout_preview_substitutions where client_id = $1 and workout_id = $2",
      [clientId, workoutId],
    );
  }
  await applyProgramSubstitutionsToSession(clientId, workoutId, sessionId);
}

async function loadProgramSubstitutions(clientId: string) {
  return sql<Record<string, unknown>>(
    `select sub.*, e.muscle_group, e.equipment, e.cues, e.video_url, e.media_id
     from client_program_substitutions sub
     left join exercises e on e.id = sub.substitute_exercise_id
     where sub.client_id = $1
     order by sub.created_at desc`,
    [clientId],
  );
}

function programSwapForMove(move: Record<string, unknown>, swaps: Record<string, unknown>[]) {
  const exerciseId = move.exercise_id ? String(move.exercise_id) : "";
  const name = String(move.exercise_name ?? "").toLowerCase();
  return swaps.find((swap) => {
    if (exerciseId && swap.original_exercise_id && String(swap.original_exercise_id) === exerciseId) return true;
    return String(swap.original_exercise_name ?? "").toLowerCase() === name;
  });
}

function overlayProgramSubstitutions(
  programmed: Record<string, unknown>[],
  substitutions: Record<string, unknown>[],
): Record<string, unknown>[] {
  return programmed.map((move) => {
    const swap = programSwapForMove(move, substitutions);
    if (!swap) {
      return {
        ...move,
        original_exercise_id: move.exercise_id,
        original_exercise_name: move.exercise_name,
        substituted_from_exercise_name: null,
        substituted: false,
        substitution_scope: null,
      };
    }
    const library = Boolean(swap.substitute_exercise_id);
    return {
      ...move,
      original_exercise_id: move.exercise_id,
      original_exercise_name: swap.original_exercise_name || move.exercise_name,
      exercise_id: swap.substitute_exercise_id ?? null,
      exercise_name: swap.substitute_exercise_name,
      muscle_group: library ? swap.muscle_group : move.muscle_group,
      equipment: library ? swap.equipment : "",
      cues: library ? swap.cues : "",
      video_url: library ? swap.video_url : null,
      media_id: library ? swap.media_id : null,
      substituted_from_exercise_name: swap.original_exercise_name || move.exercise_name,
      substituted: true,
      substitution_scope: "program",
    };
  });
}

async function applyProgramSubstitutionsToSession(clientId: string, workoutId: string, sessionId: string) {
  const swaps = await loadProgramSubstitutions(clientId);
  if (!swaps.length) return;
  const moves = await sql<Record<string, unknown>>(
    `select we.id, we.exercise_id, e.name as exercise_name
     from workout_exercises we
     join exercises e on e.id = we.exercise_id
     where we.workout_id = $1`,
    [workoutId],
  );
  const existing = await sql<{ workout_exercise_id: string; scope: string }>(
    "select workout_exercise_id, scope from session_exercise_substitutions where session_id = $1",
    [sessionId],
  );
  const todayTaken = new Set(
    existing.filter((row) => row.scope !== "program").map((row) => String(row.workout_exercise_id)),
  );
  for (const move of moves) {
    if (todayTaken.has(String(move.id))) continue;
    const swap = programSwapForMove(move, swaps);
    if (!swap) continue;
    await sql(
      `insert into session_exercise_substitutions (
          id, session_id, workout_exercise_id, original_exercise_id, original_exercise_name,
          substitute_exercise_id, substitute_exercise_name, scope
       ) values ($1,$2,$3,$4,$5,$6,$7,'program')
       on conflict (session_id, workout_exercise_id)
       do update set
         substitute_exercise_id = excluded.substitute_exercise_id,
         substitute_exercise_name = excluded.substitute_exercise_name,
         scope = 'program'
       where session_exercise_substitutions.scope = 'program'`,
      [
        randomUUID(),
        sessionId,
        move.id,
        move.exercise_id,
        move.exercise_name,
        swap.substitute_exercise_id,
        swap.substitute_exercise_name,
      ],
    );
  }
}

async function saveProgramSubstitution(
  clientId: string,
  originalExerciseId: string | null,
  originalExerciseName: string,
  substituteId: string | null,
  substituteName: string,
) {
  await sql(
    `delete from client_program_substitutions
     where client_id = $1
       and (
         ($2::uuid is not null and original_exercise_id = $2)
         or lower(original_exercise_name) = lower($3)
       )`,
    [clientId, originalExerciseId, originalExerciseName],
  );
  await sql(
    `insert into client_program_substitutions (
        id, client_id, original_exercise_id, original_exercise_name,
        substitute_exercise_id, substitute_exercise_name
     ) values ($1,$2,$3,$4,$5,$6)`,
    [randomUUID(), clientId, originalExerciseId, originalExerciseName, substituteId, substituteName],
  );
  const openSessions = await sql<{ id: string; workout_id: string }>(
    `select id, workout_id from workout_sessions
     where client_id = $1 and status = 'in_progress'`,
    [clientId],
  );
  for (const session of openSessions) {
    await applyProgramSubstitutionsToSession(clientId, session.workout_id, session.id);
  }
}

async function clearProgramSubstitution(clientId: string, originalExerciseId: string | null, originalExerciseName: string) {
  await sql(
    `delete from client_program_substitutions
     where client_id = $1
       and (
         ($2::uuid is not null and original_exercise_id = $2)
         or lower(original_exercise_name) = lower($3)
       )`,
    [clientId, originalExerciseId, originalExerciseName],
  );
  await sql(
    `delete from workout_preview_substitutions
     where client_id = $1 and scope = 'program'
       and (
         ($2::uuid is not null and original_exercise_id = $2)
         or lower(original_exercise_name) = lower($3)
       )`,
    [clientId, originalExerciseId, originalExerciseName],
  );
  await sql(
    `delete from session_exercise_substitutions
     where scope = 'program'
       and session_id in (select id from workout_sessions where client_id = $1 and status = 'in_progress')
       and (
         ($2::uuid is not null and original_exercise_id = $2)
         or lower(original_exercise_name) = lower($3)
       )`,
    [clientId, originalExerciseId, originalExerciseName],
  );
}

function overlaySubstitutions(
  programmed: Record<string, unknown>[],
  substitutions: Record<string, unknown>[],
): Record<string, unknown>[] {
  const byMove = new Map(substitutions.map((row) => [String(row.workout_exercise_id), row]));
  return programmed.map((move) => {
    const swap = byMove.get(String(move.id));
    if (!swap) {
      return {
        ...move,
        original_exercise_id: move.original_exercise_id ?? move.exercise_id,
        original_exercise_name: move.original_exercise_name || move.exercise_name,
        substituted_from_exercise_name: move.substituted_from_exercise_name ?? null,
        substituted: Boolean(move.substituted),
        substitution_scope: move.substitution_scope ?? null,
      };
    }
    const library = Boolean(swap.substitute_exercise_id);
    const fromName = String(move.exercise_name || swap.original_exercise_name || "");
    return {
      ...move,
      original_exercise_id: move.original_exercise_id ?? move.exercise_id,
      original_exercise_name: move.original_exercise_name || swap.original_exercise_name || move.exercise_name,
      exercise_id: swap.substitute_exercise_id ?? null,
      exercise_name: swap.substitute_exercise_name,
      muscle_group: library ? swap.muscle_group : move.muscle_group,
      equipment: library ? swap.equipment : "",
      cues: library ? swap.cues : "",
      video_url: library ? swap.video_url : null,
      media_id: library ? swap.media_id : null,
      substituted_from_exercise_name: fromName,
      substituted: true,
      substitution_scope: swap.scope === "program" ? "program" : "today",
    };
  });
}

async function getWorkoutPreview(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  const workoutId = url.searchParams.get("workoutId") || "";
  if (!clientId || !workoutId) return badRequest("Choose a workout");
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  if (viewer.kind === "client" && viewer.clientId !== clientId) {
    return json({ error: "You can only preview your own workouts" }, 403);
  }
  const workout = await workoutInScope(viewer, workoutId);
  if (!workout) return notFound("Workout not found");
  if (!(await workoutAvailableToClient(workout, client))) return notFound("Workout not found");
  const programmed = await sql<Record<string, unknown>>(
    `select we.*, e.name as exercise_name, e.muscle_group, e.equipment, e.cues, e.video_url, e.media_id, e.tracking
     from workout_exercises we
     join exercises e on e.id = we.exercise_id
     where we.workout_id = $1
     order by we.sort_order`,
    [workoutId],
  );
  const substitutions = await sql<Record<string, unknown>>(
    `select sub.*, e.muscle_group, e.equipment, e.cues, e.video_url, e.media_id
     from workout_preview_substitutions sub
     left join exercises e on e.id = sub.substitute_exercise_id
     where sub.client_id = $1 and sub.workout_id = $2`,
    [clientId, workoutId],
  );
  const exercises = overlaySubstitutions(
    overlayProgramSubstitutions(programmed, await loadProgramSubstitutions(clientId)),
    substitutions,
  );
  const lastTimes = await lastTimesForMoves(
    clientId,
    "00000000-0000-4000-8000-000000000000",
    workoutId,
    exercises.map((move) => ({
      exercise_id: move.exercise_id ? String(move.exercise_id) : null,
      exercise_name: String(move.exercise_name),
    })),
  );
  return json({
    workout: {
      id: workout.id,
      name: workout.name,
      focus: workout.focus,
      instruction: workout.instruction ?? "",
    },
    exercises: await withMoveNotes(
      clientId,
      exercises.map((move, index) => ({ ...move, last_time: lastTimes[index] })),
    ),
  });
}

async function requirePreviewClient(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = viewer.kind === "client" ? viewer.clientId : str(body.client_id);
  if (!clientId) {
    return { error: json({ error: "Choose a client workout to substitute" }, 403) };
  }
  const workoutId = str(body.workout_id);
  const workoutExerciseId = str(body.workout_exercise_id);
  if (!workoutId || !workoutExerciseId) return { error: badRequest("Choose an exercise to substitute") };
  const client = await clientInScope(viewer, clientId);
  if (!client) return { error: notFound("Client not found") };
  const workout = await workoutInScope(viewer, workoutId);
  if (!workout || String(workout.program_id) !== String(client.program_id ?? "")) {
    return { error: notFound("Workout not found") };
  }
  const move = await sqlOne<{ id: string; exercise_id: string; exercise_name: string }>(
    `select we.id, we.exercise_id, e.name as exercise_name
     from workout_exercises we
     join exercises e on e.id = we.exercise_id
     where we.id = $1 and we.workout_id = $2`,
    [workoutExerciseId, workoutId],
  );
  if (!move) return { error: notFound("Exercise not found in this workout") };
  return { clientId, workoutId, workoutExerciseId, move };
}

async function substitutePreviewExercise(viewer: Viewer, body: Record<string, unknown>) {
  const owned = await requirePreviewClient(viewer, body);
  if ("error" in owned && owned.error) return owned.error;
  const customName = str(body.custom_name).slice(0, 120);
  const exerciseId = str(body.exercise_id);
  let substituteId: string | null = null;
  let substituteName = customName;
  if (exerciseId) {
    const exercise = await sqlOne<{ id: string; name: string }>(
      "select id, name from exercises where id = $1 and scope = $2",
      [exerciseId, viewer.scope],
    );
    if (!exercise) return notFound("Exercise not found");
    substituteId = exercise.id;
    substituteName = exercise.name;
  }
  if (!substituteName) return badRequest("Pick a substitute exercise or enter a custom name");
  const scope = str(body.scope) === "program" ? "program" : "today";
  if (
    substituteId === owned.move!.exercise_id ||
    substituteName.toLowerCase() === owned.move!.exercise_name.toLowerCase()
  ) {
    await sql(
      `delete from workout_preview_substitutions
       where client_id = $1 and workout_id = $2 and workout_exercise_id = $3`,
      [owned.clientId, owned.workoutId, owned.workoutExerciseId],
    );
  } else {
    await sql(
      `insert into workout_preview_substitutions (
          id, client_id, workout_id, workout_exercise_id, original_exercise_id, original_exercise_name,
          substitute_exercise_id, substitute_exercise_name, scope
       ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       on conflict (client_id, workout_id, workout_exercise_id)
       do update set
         substitute_exercise_id = excluded.substitute_exercise_id,
         substitute_exercise_name = excluded.substitute_exercise_name,
         scope = excluded.scope,
         created_at = now()`,
      [
        randomUUID(),
        owned.clientId,
        owned.workoutId,
        owned.workoutExerciseId,
        owned.move!.exercise_id,
        owned.move!.exercise_name,
        substituteId,
        substituteName,
        scope,
      ],
    );
    await recordSubstitutePick(
      owned.clientId!,
      owned.move!.exercise_id,
      owned.move!.exercise_name,
      substituteId,
      substituteName,
    );
    if (scope === "program") {
      await saveProgramSubstitution(
        owned.clientId!,
        owned.move!.exercise_id,
        owned.move!.exercise_name,
        substituteId,
        substituteName,
      );
    }
  }
  const url = new URL("http://local/api/workout-preview");
  url.searchParams.set("clientId", owned.clientId!);
  url.searchParams.set("workoutId", owned.workoutId!);
  return getWorkoutPreview(viewer, url);
}

async function revertPreviewExercise(viewer: Viewer, body: Record<string, unknown>) {
  const owned = await requirePreviewClient(viewer, body);
  if ("error" in owned && owned.error) return owned.error;
  const previewSwap = await sqlOne<{ scope: string; original_exercise_id: string | null; original_exercise_name: string }>(
    `select scope, original_exercise_id, original_exercise_name
     from workout_preview_substitutions
     where client_id = $1 and workout_id = $2 and workout_exercise_id = $3`,
    [owned.clientId, owned.workoutId, owned.workoutExerciseId],
  );
  await sql(
    `delete from workout_preview_substitutions
     where client_id = $1 and workout_id = $2 and workout_exercise_id = $3`,
    [owned.clientId, owned.workoutId, owned.workoutExerciseId],
  );
  const programSwap = previewSwap?.scope === "program" || !previewSwap
    ? programSwapForMove(
        { exercise_id: owned.move!.exercise_id, exercise_name: owned.move!.exercise_name },
        await loadProgramSubstitutions(owned.clientId!),
      )
    : null;
  if (previewSwap?.scope === "program" || (!previewSwap && programSwap)) {
    await clearProgramSubstitution(
      owned.clientId!,
      owned.move!.exercise_id,
      owned.move!.exercise_name,
    );
  }
  const url = new URL("http://local/api/workout-preview");
  url.searchParams.set("clientId", owned.clientId!);
  url.searchParams.set("workoutId", owned.workoutId!);
  return getWorkoutPreview(viewer, url);
}

async function getSession(viewer: Viewer, sessionId: string) {
  const session = await sqlOne<Record<string, unknown>>(
    `select s.*, w.name as workout_name, w.focus, w.instruction, w.week_number, w.day_number, c.name as client_name
     from workout_sessions s
     join workouts w on w.id = s.workout_id
     join clients c on c.id = s.client_id
     where s.id = $1 and c.scope = $2`,
    [sessionId, viewer.scope],
  );
  if (!session) return notFound("Session not found");
  if (viewer.kind === "client" && viewer.clientId !== String(session.client_id)) {
    return json({ error: "You can only open your own workout logs" }, 403);
  }
  if (viewer.kind === "trainer") await clientInScope(viewer, String(session.client_id));
  if (String(session.status) === "in_progress") {
    await applyProgramSubstitutionsToSession(String(session.client_id), String(session.workout_id), sessionId);
  }
  const programmed = await sql<Record<string, unknown>>(
    `select we.*, e.name as exercise_name, e.muscle_group, e.equipment, e.cues, e.video_url, e.media_id, e.tracking
     from workout_exercises we
     join exercises e on e.id = we.exercise_id
     where we.workout_id = $1
     order by we.sort_order`,
    [session.workout_id],
  );
  const substitutions = await sql<Record<string, unknown>>(
    `select sub.*, e.muscle_group, e.equipment, e.cues, e.video_url, e.media_id
     from session_exercise_substitutions sub
     left join exercises e on e.id = sub.substitute_exercise_id
     where sub.session_id = $1`,
    [sessionId],
  );
  const exercises = overlaySubstitutions(programmed, substitutions);
  const logs = await sql(
    "select * from set_logs where session_id = $1 order by set_number",
    [sessionId],
  );
  const lastTimes = await lastTimesForMoves(
    String(session.client_id),
    sessionId,
    String(session.workout_id),
    exercises.map((move) => ({
      exercise_id: move.exercise_id ? String(move.exercise_id) : null,
      exercise_name: String(move.exercise_name),
    })),
  );
  const withHistory: Record<string, unknown>[] = exercises.map((move, index) => ({ ...move, last_time: lastTimes[index] }));
  const previousLogs = withHistory.flatMap((move) =>
    (((move.last_time as { sets?: { set_number: number; weight: string | null; reps: number | null }[] } | null)?.sets) ?? []).map((set) => ({
      workout_exercise_id: move.id,
      exercise_id: move.exercise_id,
      set_number: set.set_number,
      weight: set.weight,
      reps: set.reps,
      completed: true,
    })),
  );
  const previousNote = await sqlOne<{ notes: string }>(
    `select notes from workout_sessions
     where client_id = $1 and workout_id = $2 and id <> $3 and btrim(notes) <> ''
     order by started_at desc
     limit 1`,
    [session.client_id, session.workout_id, sessionId],
  );
  return json({
    session,
    exercises: await withMoveNotes(String(session.client_id), withHistory),
    logs,
    previousLogs,
    previous_note: previousNote?.notes ?? "",
  });
}

async function withMoveNotes(clientId: string, exercises: Record<string, unknown>[]) {
  const rows = await sql<{ note_key: string; note: string }>(
    "select note_key, note from client_move_notes where client_id = $1",
    [clientId],
  );
  const notes = new Map(rows.map((row) => [row.note_key, row.note]));
  return exercises.map((move) => ({
    ...move,
    move_note:
      notes.get(moveNoteKey(move.exercise_id ? String(move.exercise_id) : null, String(move.exercise_name ?? ""))) ?? "",
  }));
}

async function listMoveNotes(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const notes = await sql(
    "select note_key, exercise_id, exercise_name, note from client_move_notes where client_id = $1 order by exercise_name",
    [clientId],
  );
  return json({ notes });
}

async function saveMoveNote(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = viewer.kind === "client" ? viewer.clientId : str(body.client_id);
  if (!clientId) return badRequest("Choose a client");
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const exerciseId = str(body.exercise_id) || null;
  let exerciseName = str(body.exercise_name).slice(0, 120);
  if (exerciseId) {
    const exercise = await sqlOne<{ id: string; name: string }>(
      "select id, name from exercises where id = $1 and scope = $2",
      [exerciseId, viewer.scope],
    );
    if (!exercise) return notFound("Exercise not found");
    exerciseName = exercise.name;
  }
  if (!exerciseName) return badRequest("Choose an exercise");
  const note = str(body.note).trim().slice(0, 280);
  const noteKey = moveNoteKey(exerciseId, exerciseName);
  if (!note) {
    await sql("delete from client_move_notes where client_id = $1 and note_key = $2", [clientId, noteKey]);
    return json({ note: "" });
  }
  await sql(
    `insert into client_move_notes (id, client_id, note_key, exercise_id, exercise_name, note, updated_at)
     values ($1,$2,$3,$4,$5,$6,now())
     on conflict (client_id, note_key)
     do update set exercise_id = excluded.exercise_id, exercise_name = excluded.exercise_name, note = excluded.note, updated_at = now()`,
    [randomUUID(), clientId, noteKey, exerciseId, exerciseName, note],
  );
  return json({ note });
}

async function withSessionSubstitutions(sessions: Record<string, unknown>[]) {
  if (!sessions.length) return sessions;
  const ids = sessions.map((session) => String(session.id));
  const rows = await sql<{
    session_id: string;
    substitute_exercise_name: string;
    original_exercise_name: string;
  }>(
    `select session_id, substitute_exercise_name, original_exercise_name
     from session_exercise_substitutions
     where session_id = any($1::uuid[])
     order by created_at`,
    [ids],
  );
  const grouped = new Map<string, { substitute_exercise_name: string; original_exercise_name: string }[]>();
  for (const row of rows) {
    const list = grouped.get(row.session_id) ?? [];
    list.push({
      substitute_exercise_name: row.substitute_exercise_name,
      original_exercise_name: row.original_exercise_name,
    });
    grouped.set(row.session_id, list);
  }
  return sessions.map((session) => ({
    ...session,
    substitutions: grouped.get(String(session.id)) ?? [],
  }));
}

async function requireOwnSession(viewer: Viewer, sessionId: string) {
  const session = await sessionInScope(viewer, sessionId);
  if (!session) return { error: notFound("Session not found") };
  if (viewer.kind === "client" && viewer.clientId !== session.client_id) {
    return { error: json({ error: "You can only substitute exercises in your own workout sessions" }, 403) };
  }
  if (viewer.kind === "trainer") await clientInScope(viewer, session.client_id);
  const full = await sqlOne<{ id: string; client_id: string; workout_id: string }>(
    "select id, client_id, workout_id from workout_sessions where id = $1",
    [sessionId],
  );
  if (!full) return { error: notFound("Session not found") };
  return { session: full };
}

async function stampSetSubstitutions(sessionId: string, workoutExerciseId: string) {
  const swap = await sqlOne<{
    original_exercise_name: string;
    substitute_exercise_id: string | null;
    substitute_exercise_name: string;
  }>(
    `select original_exercise_name, substitute_exercise_id, substitute_exercise_name
     from session_exercise_substitutions
     where session_id = $1 and workout_exercise_id = $2`,
    [sessionId, workoutExerciseId],
  );
  await sql(
    `update set_logs
     set substituted_from_exercise_name = $3,
         substitute_exercise_id = $4,
         substitute_exercise_name = $5
     where session_id = $1 and workout_exercise_id = $2`,
    [
      sessionId,
      workoutExerciseId,
      swap?.original_exercise_name ?? null,
      swap?.substitute_exercise_id ?? null,
      swap?.substitute_exercise_name ?? null,
    ],
  );
}

async function substituteSessionExercise(viewer: Viewer, sessionId: string, body: Record<string, unknown>) {
  const owned = await requireOwnSession(viewer, sessionId);
  if ("error" in owned && owned.error) return owned.error;
  const session = owned.session!;
  const workoutExerciseId = str(body.workout_exercise_id);
  if (!workoutExerciseId) return badRequest("Choose an exercise to substitute");
  const move = await sqlOne<{ id: string; exercise_id: string; exercise_name: string }>(
    `select we.id, we.exercise_id, e.name as exercise_name
     from workout_exercises we
     join exercises e on e.id = we.exercise_id
     where we.id = $1 and we.workout_id = $2`,
    [workoutExerciseId, session.workout_id],
  );
  if (!move) return notFound("Exercise not found in this workout");

  const customName = str(body.custom_name).slice(0, 120);
  const exerciseId = str(body.exercise_id);
  let substituteId: string | null = null;
  let substituteName = customName;
  if (exerciseId) {
    const exercise = await sqlOne<{ id: string; name: string }>(
      "select id, name from exercises where id = $1 and scope = $2",
      [exerciseId, viewer.scope],
    );
    if (!exercise) return notFound("Exercise not found");
    substituteId = exercise.id;
    substituteName = exercise.name;
  }
  if (!substituteName) return badRequest("Pick a substitute exercise or enter a custom name");
  const scope = str(body.scope) === "program" ? "program" : "today";
  if (substituteId === move.exercise_id || substituteName.toLowerCase() === move.exercise_name.toLowerCase()) {
    await sql(
      "delete from session_exercise_substitutions where session_id = $1 and workout_exercise_id = $2",
      [sessionId, workoutExerciseId],
    );
    await stampSetSubstitutions(sessionId, workoutExerciseId);
    return getSession(viewer, sessionId);
  }

  await sql(
    `insert into session_exercise_substitutions (
        id, session_id, workout_exercise_id, original_exercise_id, original_exercise_name,
        substitute_exercise_id, substitute_exercise_name, scope
     ) values ($1,$2,$3,$4,$5,$6,$7,$8)
     on conflict (session_id, workout_exercise_id)
     do update set
       substitute_exercise_id = excluded.substitute_exercise_id,
       substitute_exercise_name = excluded.substitute_exercise_name,
       scope = excluded.scope,
       created_at = now()`,
    [
      randomUUID(),
      sessionId,
      workoutExerciseId,
      move.exercise_id,
      move.exercise_name,
      substituteId,
      substituteName,
      scope,
    ],
  );
  await recordSubstitutePick(
    session.client_id,
    move.exercise_id,
    move.exercise_name,
    substituteId,
    substituteName,
  );
  if (scope === "program") {
    await saveProgramSubstitution(
      session.client_id,
      move.exercise_id,
      move.exercise_name,
      substituteId,
      substituteName,
    );
  }
  await stampSetSubstitutions(sessionId, workoutExerciseId);
  return getSession(viewer, sessionId);
}

async function revertSessionExercise(viewer: Viewer, sessionId: string, body: Record<string, unknown>) {
  const owned = await requireOwnSession(viewer, sessionId);
  if ("error" in owned && owned.error) return owned.error;
  const workoutExerciseId = str(body.workout_exercise_id);
  if (!workoutExerciseId) return badRequest("Choose an exercise to revert");
  const current = await sqlOne<{
    scope: string;
    original_exercise_id: string | null;
    original_exercise_name: string;
  }>(
    `select scope, original_exercise_id, original_exercise_name
     from session_exercise_substitutions
     where session_id = $1 and workout_exercise_id = $2`,
    [sessionId, workoutExerciseId],
  );
  await sql(
    "delete from session_exercise_substitutions where session_id = $1 and workout_exercise_id = $2",
    [sessionId, workoutExerciseId],
  );
  if (current?.scope === "program") {
    await clearProgramSubstitution(
      owned.session!.client_id,
      current.original_exercise_id,
      current.original_exercise_name,
    );
  }
  await stampSetSubstitutions(sessionId, workoutExerciseId);
  return getSession(viewer, sessionId);
}

async function logSet(viewer: Viewer, sessionId: string, body: Record<string, unknown>) {
  const session = await sessionInScope(viewer, sessionId);
  if (!session) return notFound("Session not found");
  if (viewer.kind === "client" && viewer.clientId !== session.client_id) {
    return json({ error: "You can only edit your own workout logs" }, 403);
  }
  const workoutExerciseId = str(body.workout_exercise_id);
  const setNumber = num(body.set_number);
  if (!workoutExerciseId || setNumber < 1) return badRequest("Set details are required");
  const belongs = await sqlOne<{ id: string }>(
    `select we.id from workout_exercises we
     join workout_sessions s on s.workout_id = we.workout_id
     where we.id = $1 and s.id = $2`,
    [workoutExerciseId, sessionId],
  );
  if (!belongs) return notFound("Exercise not found in this workout");
  const swap = await sqlOne<{
    original_exercise_name: string;
    substitute_exercise_id: string | null;
    substitute_exercise_name: string;
  }>(
    `select original_exercise_name, substitute_exercise_id, substitute_exercise_name
     from session_exercise_substitutions
     where session_id = $1 and workout_exercise_id = $2`,
    [sessionId, workoutExerciseId],
  );
  await sql(
    `insert into set_logs (
        id, session_id, workout_exercise_id, set_number, weight, weight_unit, reps, completed,
        substituted_from_exercise_name, substitute_exercise_id, substitute_exercise_name,
        duration_seconds, speed, resistance
     )
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     on conflict (session_id, workout_exercise_id, set_number)
     do update set
       weight = excluded.weight,
       weight_unit = excluded.weight_unit,
       reps = excluded.reps,
       completed = excluded.completed,
       duration_seconds = excluded.duration_seconds,
       speed = excluded.speed,
       resistance = excluded.resistance,
       substituted_from_exercise_name = excluded.substituted_from_exercise_name,
       substitute_exercise_id = excluded.substitute_exercise_id,
       substitute_exercise_name = excluded.substitute_exercise_name`,
    [
      randomUUID(),
      sessionId,
      workoutExerciseId,
      setNumber,
      normalizeLiftWeight(body.weight),
      inferWeightUnit(body.weight, body.weight_unit),
      body.reps === "" || body.reps === undefined ? null : num(body.reps),
      body.completed !== false,
      swap?.original_exercise_name ?? null,
      swap?.substitute_exercise_id ?? null,
      swap?.substitute_exercise_name ?? null,
      body.duration_seconds === "" || body.duration_seconds == null ? null : num(body.duration_seconds),
      str(body.speed),
      str(body.resistance),
    ],
  );
  return getSession(viewer, sessionId);
}

async function getWorkoutMilestones(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  return json(workoutMilestones(await completedWorkoutCount(clientId)));
}

async function completeSession(viewer: Viewer, sessionId: string) {
  const session = await sessionInScope(viewer, sessionId);
  if (!session) return notFound("Session not found");
  if (viewer.kind === "client" && viewer.clientId !== session.client_id) {
    return json({ error: "You can only edit your own workout logs" }, 403);
  }
  const current = await sqlOne<{ status: string; workout_id: string }>(
    "select status, workout_id from workout_sessions where id = $1",
    [sessionId],
  );
  const firstFinish = current?.status !== "completed";
  await sql(
    `update workout_sessions
     set status = 'completed', completed_at = coalesce(completed_at, now())
     where id = $1`,
    [sessionId],
  );
  const response = await getSession(viewer, sessionId);
  if (!firstFinish || !response.ok || !current) return response;
  const payload = await response.json();
  const celebration = await buildWorkoutCelebration(session.client_id, sessionId, current.workout_id);
  return json({ ...payload, celebration });
}

async function updateSession(viewer: Viewer, sessionId: string, body: Record<string, unknown>) {
  const session = await sessionInScope(viewer, sessionId);
  if (!session) return notFound("Session not found");
  if (viewer.kind !== "client" || viewer.clientId !== session.client_id) {
    return json({ error: "You can only edit your own workout logs" }, 403);
  }
  if (typeof body.notes === "string") {
    const notes = body.notes.slice(0, 2000);
    await sql("update workout_sessions set notes = $2 where id = $1", [sessionId, notes]);
    await notifyTrainerOfWorkoutNote(session.client_id, sessionId, notes);
  }
  if (body.status === "completed") {
    await sql(
      `update workout_sessions
       set status = 'completed', completed_at = coalesce(completed_at, now())
       where id = $1`,
      [sessionId],
    );
  }
  return getSession(viewer, sessionId);
}

async function notifyTrainerOfWorkoutNote(clientId: string, sessionId: string, notes: string) {
  const trimmed = notes.trim();
  if (!trimmed) return;
  const session = await sqlOne<{
    notes_notified: string;
    workout_name: string;
    coach_id: string | null;
    assigned_trainer_id: string | null;
    client_name: string;
    scope: string;
  }>(
    `select s.notes_notified, w.name as workout_name, c.coach_id, c.assigned_trainer_id, c.name as client_name, c.scope
     from workout_sessions s
     join workouts w on w.id = s.workout_id
     join clients c on c.id = s.client_id
     where s.id = $1 and s.client_id = $2`,
    [sessionId, clientId],
  );
  if (!session || session.notes_notified.trim() === trimmed) return;
  const trainer = session.assigned_trainer_id
    ? await sqlOne<{ email: string; name: string }>(
        "select email, name from trainer_accounts where id = $1",
        [session.assigned_trainer_id],
      )
    : null;
  const coach = await sqlOne<{ id: string }>(
    `select id from coaches
     where scope = $1 and ($2::uuid is null or id = $2 or lower(email) = lower($3))
     order by case when lower(email) = lower($3) then 0 else 1 end
     limit 1`,
    [session.scope, session.coach_id, trainer?.email ?? ""],
  );
  if (!coach) return;
  await sql(
    `insert into messages (id, client_id, coach_id, sender_role, sender_name, body)
     values ($1,$2,$3,'client',$4,$5)`,
    [
      randomUUID(),
      clientId,
      coach.id,
      session.client_name,
      `Workout note · ${session.workout_name}: ${trimmed}`,
    ],
  );
  await sql("update workout_sessions set notes_notified = $2 where id = $1", [sessionId, trimmed]);
  if (trainer?.email) {
    const origin = process.env.APP_ORIGIN?.trim() || "https://apf-wellness-app.apps.grok.bot";
    await sendTrainerNoteEmail({
      to: trainer.email,
      clientName: session.client_name,
      note: trimmed,
      link: `${origin}/coach/messages?client=${clientId}`,
    }).catch(() => undefined);
  }
}

async function discardSession(viewer: Viewer, sessionId: string) {
  const session = await sqlOne<{ id: string; client_id: string; status: string }>(
    `select s.id, s.client_id, s.status from workout_sessions s join clients c on c.id = s.client_id
     where s.id = $1 and c.scope = $2`,
    [sessionId, viewer.scope],
  );
  if (!session) return notFound("Session not found");
  if (viewer.kind !== "client" || viewer.clientId !== session.client_id) {
    return json({ error: "You can only discard your own workout" }, 403);
  }
  if (session.status !== "in_progress") {
    return badRequest("Only an in-progress workout can be discarded");
  }
  await sql("delete from set_logs where session_id = $1", [sessionId]);
  await sql("delete from workout_sessions where id = $1", [sessionId]);
  return json({ ok: true });
}

async function getNutrition(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const day = url.searchParams.get("date") || studioToday();
  const client = await clientInScope(viewer, clientId);
  const logs = await sql(
    "select * from nutrition_logs where client_id = $1 and logged_on = $2::date order by created_at",
    [clientId, day],
  );
  const recent = await sql(
    `select food_name, calories, protein, carbs, fats, fiber, sodium_mg, sugar, saturated_fat, cholesterol_mg, potassium_mg, calcium_mg, iron_mg, vitamin_d_mcg, serving_qty, serving_unit, servings, food_id, max(created_at) as last_logged
     from nutrition_logs
     where client_id = $1
     group by food_name, calories, protein, carbs, fats, fiber, sodium_mg, sugar, saturated_fat, cholesterol_mg, potassium_mg, calcium_mg, iron_mg, vitamin_d_mcg, serving_qty, serving_unit, servings, food_id
     order by last_logged desc
     limit 12`,
    [clientId],
  );
  const frequent = await sql(
    `select food_name, count(*)::int as times,
            avg(calories) as calories, avg(protein) as protein, avg(carbs) as carbs, avg(fats) as fats,
            avg(fiber) as fiber, avg(sodium_mg) as sodium_mg, avg(sugar) as sugar, avg(saturated_fat) as saturated_fat,
            avg(cholesterol_mg) as cholesterol_mg, avg(potassium_mg) as potassium_mg, avg(calcium_mg) as calcium_mg,
            avg(iron_mg) as iron_mg, avg(vitamin_d_mcg) as vitamin_d_mcg,
            max(serving_qty) as serving_qty, max(serving_unit) as serving_unit, max(servings) as servings
     from nutrition_logs
     where client_id = $1
     group by food_name
     order by times desc, food_name
     limit 12`,
    [clientId],
  );
  const water = await sqlOne(
    "select ounces from water_logs where client_id = $1 and logged_on = $2::date",
    [clientId, day],
  );
  const dayNote = await sqlOne(
    "select body from nutrition_day_notes where client_id = $1 and logged_on = $2::date",
    [clientId, day],
  );
  const dayTarget = await dayTargetFor(clientId, day);
  const trainingWeekdays = await trainingWeekdaysForClient(clientId);
  const pendingMacro = await sqlOne(
    `select id, request_type, requested_note, requested_targets_json, status, created_at
     from macro_approval_requests
     where client_id = $1 and status = 'pending'
     order by created_at desc limit 1`,
    [clientId],
  );
  return json({
    client,
    day,
    weekday: studioWeekday(day),
    day_target: dayTarget,
    training_weekdays: trainingWeekdays,
    logs,
    recent,
    frequent,
    water_oz: Number((water as { ounces?: number } | null)?.ounces ?? 0),
    day_note: (dayNote as { body?: string } | null)?.body ?? "",
    pending_macro_request: pendingMacro,
  });
}

async function getNutritionTrends(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const requested = Number(url.searchParams.get("days") || 7);
  const days = requested === 14 || requested === 30 ? requested : 7;
  const end = url.searchParams.get("end") || studioToday();
  const start = addDays(end, 1 - days);
  const logs = await sql<{
    logged_on: unknown;
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    fiber: number;
    sodium_mg: number;
  }>(
    `select logged_on,
            coalesce(sum(calories),0) as calories,
            coalesce(sum(protein),0) as protein,
            coalesce(sum(carbs),0) as carbs,
            coalesce(sum(fats),0) as fats,
            coalesce(sum(fiber),0) as fiber,
            coalesce(sum(sodium_mg),0) as sodium_mg
     from nutrition_logs
     where client_id = $1 and logged_on >= $2::date and logged_on <= $3::date
     group by logged_on`,
    [clientId, start, end],
  );
  const byDay = new Map(logs.map((row) => [dateOnly(row.logged_on), row]));
  const variance = normalizeVariance(client.macro_variance_mode, client.macro_variance_value);
  const series = [];
  for (let offset = 0; offset < days; offset += 1) {
    const day = addDays(start, offset);
    const target = await dayTargetFor(clientId, day);
    const logged = byDay.get(day);
    const calories = Number(logged?.calories ?? 0);
    const protein = Number(logged?.protein ?? 0);
    const carbs = Number(logged?.carbs ?? 0);
    const fats = Number(logged?.fats ?? 0);
    const fiber = Number(logged?.fiber ?? 0);
    const sodium = Number(logged?.sodium_mg ?? 0);
    const hasLog = Boolean(logged);
    const calorieStatus = macroStatus(calories, Number(target.calorie_target), variance, "");
    const proteinStatus = macroStatus(protein, Number(target.protein_target), variance, "g");
    const carbStatus = macroStatus(carbs, Number(target.carb_target), variance, "g");
    const fatStatus = macroStatus(fats, Number(target.fat_target), variance, "g");
    const onTarget = hasLog && calorieStatus.onTarget && proteinStatus.onTarget && carbStatus.onTarget && fatStatus.onTarget;
    let status: "empty" | "on" | "under" | "over" = "empty";
    if (hasLog && onTarget) status = "on";
    else if (hasLog && calories > Number(target.calorie_target) + 1e-6) status = "over";
    else if (hasLog) status = "under";
    series.push({
      day,
      logged: hasLog,
      calories,
      protein,
      carbs,
      fats,
      fiber,
      sodium_mg: sodium,
      calorie_target: Number(target.calorie_target),
      protein_target: Number(target.protein_target),
      carb_target: Number(target.carb_target),
      fat_target: Number(target.fat_target),
      fiber_target: Number(target.fiber_target ?? 25),
      on_target: onTarget,
      status,
    });
  }
  const loggedDays = series.filter((row) => row.logged);
  const count = loggedDays.length || 1;
  const sum = loggedDays.reduce(
    (acc, row) => ({
      calories: acc.calories + row.calories,
      protein: acc.protein + row.protein,
      carbs: acc.carbs + row.carbs,
      fats: acc.fats + row.fats,
      fiber: acc.fiber + row.fiber,
      sodium_mg: acc.sodium_mg + row.sodium_mg,
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0, sodium_mg: 0 },
  );
  return json({
    days,
    start,
    end,
    days_logged: loggedDays.length,
    days_on_target: loggedDays.filter((row) => row.on_target).length,
    averages: {
      calories: loggedDays.length ? sum.calories / count : 0,
      protein: loggedDays.length ? sum.protein / count : 0,
      carbs: loggedDays.length ? sum.carbs / count : 0,
      fats: loggedDays.length ? sum.fats / count : 0,
      fiber: loggedDays.length ? sum.fiber / count : 0,
      sodium_mg: loggedDays.length ? sum.sodium_mg / count : 0,
    },
    series,
    client: {
      name: client.name,
      macro_variance_mode: client.macro_variance_mode,
      macro_variance_value: client.macro_variance_value,
      sodium_limit_mg: client.sodium_limit_mg,
    },
  });
}

function trainingWeekdaysFromDays(daysPerWeek: number | null | undefined) {
  return (daysPerWeek ?? 4) >= 5 ? [1, 2, 3, 4, 5] : [1, 2, 4, 5];
}

async function trainingWeekdaysForProgram(programId: string | null) {
  if (!programId) return trainingWeekdaysFromDays(4);
  const program = await sqlOne<{ days_per_week: number }>(
    "select days_per_week from programs where id = $1",
    [programId],
  );
  return trainingWeekdaysFromDays(program?.days_per_week);
}

async function trainingWeekdaysForClient(clientId: string) {
  const row = await sqlOne<{ days_per_week: number | null }>(
    `select p.days_per_week
     from clients c
     left join programs p on p.id = c.program_id
     where c.id = $1`,
    [clientId],
  );
  return trainingWeekdaysFromDays(row?.days_per_week);
}

async function dayTargetFor(clientId: string, day: string) {
  const weekday = studioWeekday(day);
  const row = await sqlOne<{
    weekday: number;
    day_type: string;
    calorie_target: number;
    protein_target: number;
    carb_target: number;
    fat_target: number;
    fiber_target: number;
  }>(
    `select weekday, day_type, calorie_target, protein_target, carb_target, fat_target, fiber_target
     from client_day_targets where client_id = $1 and weekday = $2`,
    [clientId, weekday],
  );
  if (row) return row;
  const client = await sqlOne<{
    calorie_target: number;
    protein_target: number;
    carb_target: number;
    fat_target: number;
  }>("select calorie_target, protein_target, carb_target, fat_target from clients where id = $1", [
    clientId,
  ]);
  return {
    weekday,
    day_type: "Custom",
    calorie_target: client?.calorie_target ?? 1800,
    protein_target: client?.protein_target ?? 120,
    carb_target: client?.carb_target ?? 160,
    fat_target: client?.fat_target ?? 55,
    fiber_target: 25,
  };
}

async function seedDayTargets(
  clientId: string,
  targets: { calorie_target: number; protein_target: number; carb_target: number; fat_target: number },
  trainingDays = [1, 2, 4, 5],
) {
  for (let weekday = 1; weekday <= 7; weekday++) {
    const training = trainingDays.includes(weekday);
    await sql(
      `insert into client_day_targets (id, client_id, weekday, day_type, calorie_target, protein_target, carb_target, fat_target, fiber_target)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       on conflict (client_id, weekday) do nothing`,
      [
        randomUUID(),
        clientId,
        weekday,
        training ? "Training Day" : "Rest Day",
        training ? targets.calorie_target : Math.max(targets.calorie_target - 200, 1200),
        targets.protein_target,
        training ? targets.carb_target : Math.max(targets.carb_target - 40, 60),
        targets.fat_target,
        25,
      ],
    );
  }
}

const MACRO_WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type MacroSnapshot = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sodium: number;
};

async function clientMacroSnapshots(clientId: string) {
  const client = await sqlOne<{
    calorie_target: number;
    protein_target: number;
    carb_target: number;
    fat_target: number;
    sodium_limit_mg: number;
  }>(
    "select calorie_target, protein_target, carb_target, fat_target, sodium_limit_mg from clients where id = $1",
    [clientId],
  );
  const days = await sql<{
    weekday: number;
    calorie_target: number;
    protein_target: number;
    carb_target: number;
    fat_target: number;
    fiber_target: number;
  }>(
    `select weekday, calorie_target, protein_target, carb_target, fat_target, fiber_target
     from client_day_targets where client_id = $1 order by weekday`,
    [clientId],
  );
  const sodium = Number(client?.sodium_limit_mg ?? 2300);
  const byDay = new Map<number, MacroSnapshot>();
  for (let weekday = 1; weekday <= 7; weekday++) {
    const row = days.find((item) => Number(item.weekday) === weekday);
    byDay.set(weekday, {
      calories: Number(row?.calorie_target ?? client?.calorie_target ?? 1800),
      protein: Number(row?.protein_target ?? client?.protein_target ?? 120),
      carbs: Number(row?.carb_target ?? client?.carb_target ?? 160),
      fat: Number(row?.fat_target ?? client?.fat_target ?? 55),
      fiber: Number(row?.fiber_target ?? 25),
      sodium,
    });
  }
  return byDay;
}

function sameMacros(left: MacroSnapshot, right: MacroSnapshot) {
  return (
    left.calories === right.calories &&
    left.protein === right.protein &&
    left.carbs === right.carbs &&
    left.fat === right.fat &&
    left.fiber === right.fiber &&
    left.sodium === right.sodium
  );
}

async function recordMacroGoalHistory(
  viewer: Viewer,
  clientId: string,
  before: Map<number, MacroSnapshot>,
  note: string,
) {
  const after = await clientMacroSnapshots(clientId);
  const changed: number[] = [];
  for (let weekday = 1; weekday <= 7; weekday++) {
    const prev = before.get(weekday);
    const next = after.get(weekday);
    if (prev && next && !sameMacros(prev, next)) changed.push(weekday);
  }
  if (!changed.length) return;
  const first = changed[0];
  const prev = before.get(first)!;
  const next = after.get(first)!;
  const dayScope = changed.length === 7 ? "All Days" : changed.map((day) => MACRO_WEEKDAYS[day - 1]).join(", ");
  await sql(
    `insert into macro_goal_history (
       id, client_id, changed_by_user_id, changed_by_name, changed_by_kind, day_scope,
       prev_calories, prev_protein, prev_carbs, prev_fat, prev_fiber, prev_sodium,
       new_calories, new_protein, new_carbs, new_fat, new_fiber, new_sodium, note
     ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
    [
      randomUUID(),
      clientId,
      viewer.sub,
      viewer.kind === "client" ? `${viewer.name} (client)` : viewer.name,
      viewer.kind,
      dayScope,
      prev.calories,
      prev.protein,
      prev.carbs,
      prev.fat,
      prev.fiber,
      prev.sodium,
      next.calories,
      next.protein,
      next.carbs,
      next.fat,
      next.fiber,
      next.sodium,
      note.slice(0, 1000),
    ],
  );
}

async function listMacroGoalHistory(viewer: Viewer, url: URL) {
  const requested = url.searchParams.get("clientId");
  if (viewer.kind === "client" && requested && requested !== viewer.clientId) {
    return json({ error: "You can only view your own macro history" }, 403);
  }
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const rows = await sql<Record<string, unknown>>(
    `select * from macro_goal_history where client_id = $1 order by changed_at desc limit 50`,
    [clientId],
  );
  return json(rows);
}

function normalizedDayTarget(raw: Record<string, unknown>, weekday: number) {
  return {
    weekday,
    day_type: str(raw.day_type, "Custom") || "Custom",
    calorie_target: Math.max(0, Math.round(num(raw.calorie_target, 1800))),
    protein_target: Math.max(0, Math.round(num(raw.protein_target, 120))),
    carb_target: Math.max(0, Math.round(num(raw.carb_target, 160))),
    fat_target: Math.max(0, Math.round(num(raw.fat_target, 55))),
    fiber_target: Math.max(0, Math.round(num(raw.fiber_target, 25))),
  };
}

async function writeDayTarget(clientId: string, day: ReturnType<typeof normalizedDayTarget>) {
  await sql(
    `insert into client_day_targets (id, client_id, weekday, day_type, calorie_target, protein_target, carb_target, fat_target, fiber_target)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     on conflict (client_id, weekday) do update set
       day_type = excluded.day_type,
       calorie_target = excluded.calorie_target,
       protein_target = excluded.protein_target,
       carb_target = excluded.carb_target,
       fat_target = excluded.fat_target,
       fiber_target = excluded.fiber_target`,
    [
      randomUUID(),
      clientId,
      day.weekday,
      day.day_type,
      day.calorie_target,
      day.protein_target,
      day.carb_target,
      day.fat_target,
      day.fiber_target,
    ],
  );
}

async function canSaveDayTargets(viewer: Viewer, clientId: string) {
  if (viewer.kind !== "client") return true;
  const allowed = await sqlOne<{ can_edit_own_macros: boolean; assigned_trainer_id: string | null }>(
    "select can_edit_own_macros, assigned_trainer_id from clients where id = $1",
    [clientId],
  );
  return Boolean(allowed && clientCanEditOwnMacros(allowed));
}

async function getDayTargets(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const rows = await sql<Record<string, unknown>>(
    `select * from client_day_targets where client_id = $1 order by weekday`,
    [clientId],
  );
  return json(
    rows.map((row) => ({
      ...row,
      weekday: num(row.weekday),
      calorie_target: num(row.calorie_target),
      protein_target: num(row.protein_target),
      carb_target: num(row.carb_target),
      fat_target: num(row.fat_target),
      fiber_target: num(row.fiber_target, 25),
    })),
  );
}

async function saveDayTargets(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  if (!(await canSaveDayTargets(viewer, clientId))) {
    return json({ error: "Your trainer needs to approve macro edits first" }, 403);
  }
  const incoming = Array.isArray(body.days) ? body.days : [];
  const byWeekday = new Map<number, Record<string, unknown>>();
  for (const raw of incoming) {
    if (!raw || typeof raw !== "object") continue;
    const day = raw as Record<string, unknown>;
    const weekday = num(day.weekday);
    if (weekday < 1 || weekday > 7) continue;
    byWeekday.set(weekday, day);
  }
  if (byWeekday.size === 0) return badRequest("Add macro targets for each day");
  const requestedDefault =
    body.default_macros && typeof body.default_macros === "object"
      ? (body.default_macros as Record<string, unknown>)
      : null;
  const fallback = requestedDefault ?? byWeekday.get(1) ?? [...byWeekday.values()][0];
  const before = await clientMacroSnapshots(clientId);
  const savedDays = [];
  for (let weekday = 1; weekday <= 7; weekday++) {
    const source = body.same_every_day === true ? fallback : (byWeekday.get(weekday) ?? fallback);
    const day = normalizedDayTarget(source, weekday);
    await writeDayTarget(clientId, day);
    savedDays.push(day);
  }
  const defaults = normalizedDayTarget(fallback, 1);
  await sql(
    `update clients set
       calorie_target = $2, protein_target = $3, carb_target = $4, fat_target = $5,
       sodium_limit_mg = coalesce($6, sodium_limit_mg),
       default_macros_json = $7::jsonb
     where id = $1`,
    [
      clientId,
      defaults.calorie_target,
      defaults.protein_target,
      defaults.carb_target,
      defaults.fat_target,
      body.sodium_limit_mg === undefined ? null : Math.max(0, Math.round(num(body.sodium_limit_mg, 2300))),
      JSON.stringify({
        calorie_target: defaults.calorie_target,
        protein_target: defaults.protein_target,
        carb_target: defaults.carb_target,
        fat_target: defaults.fat_target,
        fiber_target: defaults.fiber_target,
      }),
    ],
  );
  await recordMacroGoalHistory(viewer, clientId, before, str(body.note));
  return getDayTargets(viewer, new URL(`http://local/api/day-targets?clientId=${clientId}`));
}

async function listMacroRequests(viewer: Viewer, url: URL) {
  if (viewer.kind === "client") {
    const clientId = viewer.clientId;
    if (!clientId) return badRequest("Choose a client");
    return json(
      await sql(
        `select * from macro_approval_requests where client_id = $1 order by created_at desc`,
        [clientId],
      ),
    );
  }
  const clientId = url.searchParams.get("clientId");
  if (clientId) {
    const client = await clientInScope(viewer, clientId);
    if (!client) return notFound("Client not found");
    return json(
      await sql(
        `select * from macro_approval_requests where client_id = $1 order by created_at desc`,
        [clientId],
      ),
    );
  }
  const filter = trainerFilterClause(viewer, url, 2);
  return json(
    await sql(
      `select r.*, c.name as client_name
       from macro_approval_requests r
       join clients c on c.id = r.client_id
       where c.scope = $1
       ${filter.sql}
       order by r.created_at desc`,
      [viewer.scope, ...filter.params],
    ),
  );
}

async function createMacroRequest(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = viewer.kind === "client" ? viewer.clientId ?? "" : str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  if (viewer.kind !== "client") return json({ error: "Only the client can send a macro request" }, 403);
  const requestType = str(body.request_type) === "targets" ? "targets" : "permission";
  const note = str(body.requested_note);
  const targets = body.requested_targets_json ?? body.targets ?? null;
  if (requestType === "permission" && note.length > 500) return badRequest("Keep the note under 500 characters");
  if (requestType === "targets" && (!targets || typeof targets !== "object")) {
    return badRequest("Add the macros you want to use");
  }
  const pending = await sqlOne(
    "select id from macro_approval_requests where client_id = $1 and status = 'pending' limit 1",
    [clientId],
  );
  if (pending) return badRequest("A macro request is already waiting for your trainer");
  await sql(
    `insert into macro_approval_requests (id, client_id, status, requested_note, requested_targets_json, request_type)
     values ($1,$2,'pending',$3,$4::jsonb,$5)`,
    [randomUUID(), clientId, note, targets ? JSON.stringify(targets) : null, requestType],
  );
  return json({ ok: true }, 201);
}

async function resolveMacroRequest(
  viewer: Viewer,
  id: string,
  body: Record<string, unknown>,
  status: "approved" | "declined",
) {
  if (viewer.kind === "client") return json({ error: "Coach access required" }, 403);
  const row = await sqlOne<{
    id: string;
    client_id: string;
    status: string;
    request_type: string;
    requested_targets_json: unknown;
  }>(
    `select r.id, r.client_id, r.status, r.request_type, r.requested_targets_json
     from macro_approval_requests r
     join clients c on c.id = r.client_id
     where r.id = $1 and c.scope = $2`,
    [id, viewer.scope],
  );
  if (!row) return notFound("Request not found");
  const client = await clientInScope(viewer, row.client_id);
  if (!client) return notFound("Request not found");
  if (row.status !== "pending") return badRequest("This request is already resolved");
  await sql(
    `update macro_approval_requests
     set status = $1, resolved_at = now(), resolved_by_trainer_id = $2
     where id = $3`,
    [status, viewer.sub, id],
  );
  if (status === "approved") {
    if (body.allow_edit === true || row.request_type === "permission") {
      await sql("update clients set can_edit_own_macros = true where id = $1", [row.client_id]);
    }
    const targets = row.requested_targets_json;
    if (row.request_type === "targets" && targets && typeof targets === "object") {
      const before = await clientMacroSnapshots(row.client_id);
      await applyMacroTargets(row.client_id, targets as Record<string, unknown>);
      await recordMacroGoalHistory(viewer, row.client_id, before, str(body.note) || "Approved client macro request");
    }
  }
  return json({ ok: true });
}

async function applyMacroTargets(clientId: string, targets: Record<string, unknown>) {
  const days = Array.isArray(targets.days) ? targets.days : null;
  if (days) {
    for (const raw of days) {
      if (!raw || typeof raw !== "object") continue;
      const day = raw as Record<string, unknown>;
      const weekday = num(day.weekday);
      if (weekday < 1 || weekday > 7) continue;
      await sql(
        `insert into client_day_targets (id, client_id, weekday, day_type, calorie_target, protein_target, carb_target, fat_target, fiber_target)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         on conflict (client_id, weekday) do update set
           day_type = excluded.day_type,
           calorie_target = excluded.calorie_target,
           protein_target = excluded.protein_target,
           carb_target = excluded.carb_target,
           fat_target = excluded.fat_target,
           fiber_target = excluded.fiber_target`,
        [
          randomUUID(),
          clientId,
          weekday,
          str(day.day_type, "Custom") || "Custom",
          num(day.calorie_target, 1800),
          num(day.protein_target, 120),
          num(day.carb_target, 160),
          num(day.fat_target, 55),
          num(day.fiber_target, 25),
        ],
      );
    }
    return;
  }
  await sql(
    `update clients set
       calorie_target = coalesce($1, calorie_target),
       protein_target = coalesce($2, protein_target),
       carb_target = coalesce($3, carb_target),
       fat_target = coalesce($4, fat_target)
     where id = $5`,
    [
      targets.calorie_target === undefined ? null : num(targets.calorie_target),
      targets.protein_target === undefined ? null : num(targets.protein_target),
      targets.carb_target === undefined ? null : num(targets.carb_target),
      targets.fat_target === undefined ? null : num(targets.fat_target),
      clientId,
    ],
  );
}

async function copyDayTargets(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  if (!(await canSaveDayTargets(viewer, clientId))) {
    return json({ error: "Your trainer needs to approve macro edits first" }, 403);
  }
  const fromWeekday = num(body.from_weekday, 1);
  const submitted = body.source && typeof body.source === "object" ? (body.source as Record<string, unknown>) : null;
  const source =
    submitted ??
    (await sqlOne<Record<string, unknown>>(
      "select * from client_day_targets where client_id = $1 and weekday = $2",
      [clientId, fromWeekday],
    ));
  if (!source) return badRequest("Choose a day to copy from");
  const before = await clientMacroSnapshots(clientId);
  const day = normalizedDayTarget(source, fromWeekday);
  for (let weekday = 1; weekday <= 7; weekday++) {
    await writeDayTarget(clientId, { ...day, weekday });
  }
  await sql(
    `update clients set
       calorie_target = $2, protein_target = $3, carb_target = $4, fat_target = $5,
       default_macros_json = $6::jsonb
     where id = $1`,
    [
      clientId,
      day.calorie_target,
      day.protein_target,
      day.carb_target,
      day.fat_target,
      JSON.stringify({
        calorie_target: day.calorie_target,
        protein_target: day.protein_target,
        carb_target: day.carb_target,
        fat_target: day.fat_target,
        fiber_target: day.fiber_target,
      }),
    ],
  );
  await recordMacroGoalHistory(viewer, clientId, before, str(body.note) || "Copied targets to all days");
  return getDayTargets(viewer, new URL(`http://local/api/day-targets?clientId=${clientId}`));
}

async function presetDayTargets(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const trainingDays = Array.isArray(body.training_days)
    ? body.training_days.map((value) => num(value)).filter((value) => value >= 1 && value <= 7)
    : [1, 2, 4, 5];
  const training = (body.training ?? {}) as Record<string, unknown>;
  const rest = (body.rest ?? {}) as Record<string, unknown>;
  const before = await clientMacroSnapshots(clientId);
  for (let weekday = 1; weekday <= 7; weekday++) {
    const isTraining = trainingDays.includes(weekday);
    const source = isTraining ? training : rest;
    await sql(
      `insert into client_day_targets (id, client_id, weekday, day_type, calorie_target, protein_target, carb_target, fat_target, fiber_target)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       on conflict (client_id, weekday) do update set
         day_type = excluded.day_type,
         calorie_target = excluded.calorie_target,
         protein_target = excluded.protein_target,
         carb_target = excluded.carb_target,
         fat_target = excluded.fat_target,
         fiber_target = excluded.fiber_target`,
      [
        randomUUID(),
        clientId,
        weekday,
        isTraining ? "Training Day" : "Rest Day",
        num(source.calorie_target, isTraining ? 1800 : 1600),
        num(source.protein_target, 120),
        num(source.carb_target, isTraining ? 160 : 120),
        num(source.fat_target, 55),
        num(source.fiber_target, 25),
      ],
    );
  }
  await recordMacroGoalHistory(viewer, clientId, before, str(body.note) || "Applied training and rest targets");
  return getDayTargets(viewer, new URL(`http://local/api/day-targets?clientId=${clientId}`));
}

async function searchExternalFoods(url: URL) {
  const q = url.searchParams.get("q")?.trim() ?? "";
  const foods = await searchOpenFoodFacts(q);
  return json({ foods, source: foods.length ? "open-food-facts" : "unavailable" });
}

async function insertNutritionLog(clientId: string, meal: string, body: Record<string, unknown>) {
  const food = str(body.food_name) || (bool(body.quick_add) ? "Quick add" : "");
  if (!food) return null;
  const id = randomUUID();
  await sql(
    `insert into nutrition_logs (id, client_id, logged_on, meal_type, food_name, calories, protein, carbs, fats, serving_qty, serving_unit, servings, food_id, fiber, sodium_mg, sugar, saturated_fat, cholesterol_mg, potassium_mg, calcium_mg, iron_mg, vitamin_d_mcg, logged_amount, logged_unit, serving_grams, serving_ml)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26)`,
    [
      id,
      clientId,
      str(body.logged_on) || studioToday(),
      meal,
      food,
      num(body.calories),
      num(body.protein),
      num(body.carbs),
      num(body.fats),
      num(body.serving_qty, 1),
      str(body.serving_unit, "serving") || "serving",
      num(body.servings, 1),
      str(body.food_id) || null,
      ...microParams(body),
      num(body.logged_amount, num(body.servings, 1)),
      str(body.logged_unit, "serving") || "serving",
      body.serving_grams === undefined || body.serving_grams === null || body.serving_grams === "" ? null : num(body.serving_grams),
      body.serving_ml === undefined || body.serving_ml === null || body.serving_ml === "" ? null : num(body.serving_ml),
    ],
  );
  return id;
}

async function addNutrition(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const meal = normalizeMeal(str(body.meal_type));
  const food = str(body.food_name) || (bool(body.quick_add) ? "Quick add" : "");
  if (!meal || !food) return badRequest("Meal and food name are required");
  await insertNutritionLog(clientId, meal, body);
  if (bool(body.save_food)) {
    await upsertStudioFood(viewer, { ...body, food_name: food });
  }
  return json({ ok: true });
}

async function addNutritionBatch(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const meal = normalizeMeal(str(body.meal_type));
  const foods = Array.isArray(body.foods) ? body.foods : [];
  if (!meal) return badRequest("Choose a meal");
  if (!foods.length) return badRequest("Choose at least one food");
  const loggedOn = str(body.logged_on) || studioToday();
  let count = 0;
  for (const raw of foods) {
    if (!raw || typeof raw !== "object") continue;
    const item = { ...(raw as Record<string, unknown>), logged_on: loggedOn };
    const id = await insertNutritionLog(clientId, meal, item);
    if (id) count += 1;
  }
  if (!count) return badRequest("Choose at least one food");
  return json({ ok: true, count });
}

async function copyNutritionDay(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const toDay = str(body.to_day) || studioToday();
  const fromDay = str(body.from_day) || addDays(toDay, -1);
  const logs = await sql<Record<string, unknown>>(
    "select * from nutrition_logs where client_id = $1 and logged_on = $2::date",
    [clientId, fromDay],
  );
  for (const log of logs) {
    await sql(
      `insert into nutrition_logs (id, client_id, logged_on, meal_type, food_name, calories, protein, carbs, fats, serving_qty, serving_unit, servings, food_id, fiber, sodium_mg, sugar, saturated_fat, cholesterol_mg, potassium_mg, calcium_mg, iron_mg, vitamin_d_mcg)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)`,
      [
        randomUUID(),
        clientId,
        toDay,
        normalizeMeal(String(log.meal_type)) ?? String(log.meal_type),
        log.food_name,
        log.calories,
        log.protein,
        log.carbs,
        log.fats,
        log.serving_qty,
        log.serving_unit,
        log.servings,
        log.food_id,
        ...microParams(log),
      ],
    );
  }
  return json({ ok: true, copied: logs.length });
}

async function copyNutritionMeal(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const meal = normalizeMeal(str(body.meal_type));
  if (!meal) return badRequest("Meal is required");
  const targetMeal = normalizeMeal(str(body.to_meal) || meal) ?? meal;
  const toDay = str(body.to_day) || studioToday();
  const fromDay = str(body.from_day) || addDays(toDay, -1);
  const logs = (await sql<Record<string, unknown>>(
    "select * from nutrition_logs where client_id = $1 and logged_on = $2::date",
    [clientId, fromDay],
  )).filter((log) => normalizeMeal(String(log.meal_type)) === meal);
  for (const log of logs) {
    await sql(
      `insert into nutrition_logs (id, client_id, logged_on, meal_type, food_name, calories, protein, carbs, fats, serving_qty, serving_unit, servings, food_id, fiber, sodium_mg, sugar, saturated_fat, cholesterol_mg, potassium_mg, calcium_mg, iron_mg, vitamin_d_mcg)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)`,
      [
        randomUUID(),
        clientId,
        toDay,
        targetMeal,
        log.food_name,
        log.calories,
        log.protein,
        log.carbs,
        log.fats,
        log.serving_qty,
        log.serving_unit,
        log.servings,
        log.food_id,
        ...microParams(log),
      ],
    );
  }
  return json({ ok: true, copied: logs.length });
}

async function searchFoodLibrary(viewer: Viewer, url: URL) {
  const q = url.searchParams.get("q")?.trim() ?? "";
  if (!q) {
    return json(
      await sql("select * from food_library where scope = $1 order by category, name", [viewer.scope]),
    );
  }
  return json(
    await sql(
      `select * from food_library
       where scope = $1 and (name ilike $2 or category ilike $2)
       order by name
       limit 30`,
      [viewer.scope, `%${q}%`],
    ),
  );
}

async function getWater(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const day = url.searchParams.get("date") || studioToday();
  const row = await sqlOne<{ ounces: number }>(
    "select ounces from water_logs where client_id = $1 and logged_on = $2::date",
    [clientId, day],
  );
  return json({ ounces: Number(row?.ounces ?? 0) });
}

async function setWater(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const day = str(body.logged_on) || studioToday();
  const ounces = Math.max(0, num(body.ounces));
  await sql(
    `insert into water_logs (id, client_id, logged_on, ounces)
     values ($1,$2,$3,$4)
     on conflict (client_id, logged_on) do update set ounces = excluded.ounces`,
    [randomUUID(), clientId, day, ounces],
  );
  return json({ ok: true, ounces });
}

async function getNutritionNotes(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const day = url.searchParams.get("date") || studioToday();
  const row = await sqlOne<{ body: string }>(
    "select body from nutrition_day_notes where client_id = $1 and logged_on = $2::date",
    [clientId, day],
  );
  return json({ body: row?.body ?? "" });
}

async function saveNutritionNotes(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const day = str(body.logged_on) || studioToday();
  await sql(
    `insert into nutrition_day_notes (id, client_id, logged_on, body, updated_at)
     values ($1,$2,$3,$4, now())
     on conflict (client_id, logged_on) do update set body = excluded.body, updated_at = now()`,
    [randomUUID(), clientId, day, str(body.body)],
  );
  return json({ ok: true });
}

async function updateNutrition(viewer: Viewer, id: string, body: Record<string, unknown>) {
  const row = await sqlOne<Record<string, unknown>>(
    `select n.* from nutrition_logs n join clients c on c.id = n.client_id
     where n.id = $1 and c.scope = $2`,
    [id, viewer.scope],
  );
  if (!row) return notFound("Food log not found");
  if (viewer.kind === "client" && viewer.clientId !== row.client_id) return notFound("Food log not found");
  const meal = body.meal_type === undefined ? String(row.meal_type) : normalizeMeal(str(body.meal_type));
  if (!meal) return badRequest("Meal is required");
  await sql(
    `update nutrition_logs set
       calories = $2, protein = $3, carbs = $4, fats = $5,
       fiber = $6, sodium_mg = $7, sugar = $8, saturated_fat = $9, cholesterol_mg = $10,
       potassium_mg = $11, calcium_mg = $12, iron_mg = $13, vitamin_d_mcg = $14,
       servings = $15, serving_qty = $16, serving_unit = $17,
       logged_amount = $18, logged_unit = $19, serving_grams = $20, serving_ml = $21,
       meal_type = $22
     where id = $1`,
    [
      id,
      num(body.calories, Number(row.calories)),
      num(body.protein, Number(row.protein)),
      num(body.carbs, Number(row.carbs)),
      num(body.fats, Number(row.fats)),
      ...microParams({ ...row, ...body }),
      num(body.servings, Number(row.servings) || 1),
      num(body.serving_qty, Number(row.serving_qty) || 1),
      str(body.serving_unit, String(row.serving_unit || "serving")) || "serving",
      num(body.logged_amount, Number(row.logged_amount ?? row.servings) || 1),
      str(body.logged_unit, String(row.logged_unit || "serving")) || "serving",
      body.serving_grams === undefined ? row.serving_grams ?? null : optionalAmount(body.serving_grams),
      body.serving_ml === undefined ? row.serving_ml ?? null : optionalAmount(body.serving_ml),
      meal,
    ],
  );
  return json({ ok: true });
}

async function deleteNutrition(viewer: Viewer, id: string) {
  const row = await sqlOne<{ id: string; client_id: string }>(
    `select n.id, n.client_id from nutrition_logs n join clients c on c.id = n.client_id
     where n.id = $1 and c.scope = $2`,
    [id, viewer.scope],
  );
  if (!row) return notFound("Food log not found");
  if (viewer.kind === "client" && viewer.clientId !== row.client_id) return notFound("Food log not found");
  await sql("delete from nutrition_logs where id = $1", [id]);
  return json({ ok: true });
}

async function listFoods(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  return json(await sql("select * from saved_foods where client_id = $1 order by food_name", [clientId]));
}

async function saveFood(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id) || (viewer.kind === "client" ? viewer.clientId ?? "" : "");
  if (clientId) {
    const client = await clientInScope(viewer, clientId);
    if (!client) return notFound("Client not found");
  } else if (viewer.kind === "client") {
    return badRequest("Choose a client");
  }
  const saved = await upsertStudioFood(viewer, body);
  if (saved instanceof Response) return saved;
  return json(saved, 201);
}

async function upsertStudioFood(viewer: Viewer, body: Record<string, unknown>) {
  const food = str(body.food_name).slice(0, 120);
  if (!food) return badRequest("Food name is required");
  const sourceUrl = str(body.source_url).slice(0, 2000);
  if (sourceUrl) {
    try {
      const parsed = new URL(sourceUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return badRequest("Source link must be http or https");
      }
    } catch {
      return badRequest("Source link must be a valid URL");
    }
  }
  const existing = await sqlOne<{ id: string }>(
    "select id from food_library where scope = $1 and lower(name) = lower($2) limit 1",
    [viewer.scope, food],
  );
  const values = [
    food,
    str(body.category, "Custom") || "Custom",
    Math.max(0.01, num(body.serving_qty, 1)),
    str(body.serving_unit, "serving").slice(0, 40) || "serving",
    Math.max(0, num(body.calories)),
    Math.max(0, num(body.protein)),
    Math.max(0, num(body.carbs)),
    Math.max(0, num(body.fats)),
    ...microParams(body),
    sourceUrl || null,
    viewer.kind,
    viewer.sub,
  ];
  if (existing) {
    await sql(
      `update food_library set
         name = $2, category = $3, serving_qty = $4, serving_unit = $5, calories = $6, protein = $7, carbs = $8, fats = $9,
         fiber = $10, sodium_mg = $11, sugar = $12, saturated_fat = $13, cholesterol_mg = $14, potassium_mg = $15,
         calcium_mg = $16, iron_mg = $17, vitamin_d_mcg = $18, source_url = coalesce($19, source_url),
         created_by_kind = $20, created_by_id = $21
       where id = $1`,
      [existing.id, ...values],
    );
    return { id: existing.id, name: food };
  }
  const id = randomUUID();
  await sql(
    `insert into food_library (
       id, scope, name, category, serving_qty, serving_unit, calories, protein, carbs, fats,
       fiber, sodium_mg, sugar, saturated_fat, cholesterol_mg, potassium_mg, calcium_mg, iron_mg, vitamin_d_mcg,
       source_url, created_by_kind, created_by_id
     ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)`,
    [id, viewer.scope, ...values],
  );
  return { id, name: food };
}

async function importNutritionFoodUrl(viewer: Viewer, body: Record<string, unknown>) {
  if (viewer.kind !== "client" && viewer.kind !== "trainer") {
    return json({ error: "Sign in required" }, 401);
  }
  const url = str(body.url);
  if (!url) return badRequest("Paste a public food link");
  try {
    return json(await importFoodFromUrl(url));
  } catch (error) {
    if (error instanceof UnsafeUrlError) return badRequest(error.message);
    return json({
      ok: false,
      message: "That site blocked automated fetching or did not return nutrition facts. Enter the food yourself.",
      food: {
        name: "",
        serving_qty: 1,
        serving_unit: "serving",
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0,
        fiber: 0,
        sodium_mg: 0,
        sugar: 0,
        saturated_fat: 0,
        source_url: url,
      },
    });
  }
}

function profilePayload(row: Record<string, unknown>) {
  return {
    id: row.id,
    name: row.name,
    email: row.email ?? "",
    phone: row.phone ?? "",
    date_of_birth: row.date_of_birth ? dateOnly(row.date_of_birth) : null,
    gender: row.gender ?? "",
    height_cm: row.height_cm === null || row.height_cm === undefined ? null : Number(row.height_cm),
    preferred_units: row.preferred_units === "metric" ? "metric" : "imperial",
    emergency_contact_name: row.emergency_contact_name ?? "",
    emergency_contact_phone: row.emergency_contact_phone ?? "",
    fitness_goals: row.fitness_goals ?? "",
    health_notes: row.health_notes ?? "",
    avatar_media_id: row.avatar_media_id ?? null,
    assigned_trainer_id: row.assigned_trainer_id ?? null,
    assigned_trainer_name: row.assigned_trainer_name ?? null,
  };
}

async function loadProfile(viewer: Viewer, clientId: string) {
  const visible = await clientInScope(viewer, clientId);
  if (!visible) return null;
  return sqlOne<Record<string, unknown>>(
    `select c.*, t.name as assigned_trainer_name
     from clients c
     left join trainer_accounts t on t.id = c.assigned_trainer_id
     where c.id = $1 and c.scope = $2`,
    [clientId, viewer.scope],
  );
}

async function getProfile(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const row = await loadProfile(viewer, clientId);
  if (!row) return notFound("Client not found");
  return json(profilePayload(row));
}

function cleanPhone(value: unknown) {
  const phone = str(value).slice(0, 40);
  if (phone && !/^[0-9+().\-\s]{7,40}$/.test(phone)) return null;
  return phone;
}

async function updateProfile(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id) || (viewer.kind === "client" ? viewer.clientId ?? "" : "");
  if (!clientId) return badRequest("Choose a client");
  const current = await loadProfile(viewer, clientId);
  if (!current) return notFound("Client not found");
  if (viewer.kind === "client" && viewer.clientId !== clientId) {
    return json({ error: "You can only edit your own profile" }, 403);
  }
  const name = str(body.name).slice(0, 120);
  if (!name) return badRequest("Full name is required");
  const email = str(body.email).toLowerCase().slice(0, 180);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return badRequest("Enter a valid email");
  const phone = cleanPhone(body.phone);
  const emergencyPhone = cleanPhone(body.emergency_contact_phone);
  if (phone === null || emergencyPhone === null) return badRequest("Enter a valid phone number");
  const dob = str(body.date_of_birth);
  if (dob && (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || dob > studioToday() || dob < "1900-01-01")) {
    return badRequest("Enter a valid date of birth");
  }
  const gender = str(body.gender).slice(0, 40);
  if (gender && !["Woman", "Man", "Non-binary", "Prefer not to say"].includes(gender)) {
    return badRequest("Choose a gender option");
  }
  const units = str(body.preferred_units) === "metric" ? "metric" : "imperial";
  const height = body.height_cm === null || body.height_cm === "" || body.height_cm === undefined ? null : num(body.height_cm);
  if (height !== null && (height < 90 || height > 250)) return badRequest("Enter a height between 90 and 250 cm");
  let avatarId: string | null = current.avatar_media_id ? String(current.avatar_media_id) : null;
  if (body.avatar_media_id === null || body.avatar_media_id === "") avatarId = null;
  else if (str(body.avatar_media_id)) {
    const media = await sqlOne<{ mime: string; uploaded_by: string | null }>(
      "select mime, uploaded_by from media where id = $1 and scope = $2",
      [str(body.avatar_media_id), viewer.scope],
    );
    if (!media || !media.mime.startsWith("image/")) return badRequest("Choose a photo uploaded in this studio");
    if (viewer.kind === "client" && media.uploaded_by !== viewer.sub) {
      return badRequest("Choose a photo you uploaded");
    }
    avatarId = str(body.avatar_media_id);
  }
  await sql(
    `update clients set
       name = $2,
       email = case when $3 = '' then email else $3 end,
       phone = $4,
       date_of_birth = $5::date,
       gender = $6,
       height_cm = $7,
       preferred_units = $8,
       emergency_contact_name = $9,
       emergency_contact_phone = $10,
       fitness_goals = $11,
       health_notes = $12,
       avatar_media_id = $13
     where id = $1 and scope = $14`,
    [
      clientId,
      name,
      email,
      phone,
      dob || null,
      gender,
      height,
      units,
      str(body.emergency_contact_name).slice(0, 120),
      emergencyPhone,
      str(body.fitness_goals).slice(0, 2000),
      str(body.health_notes).slice(0, 2000),
      avatarId,
      viewer.scope,
    ],
  );
  if (email) {
    await sql(
      `update client_accounts set email = $1, name = $2 where client_id = $3 and scope = $4`,
      [email, name, clientId, viewer.scope],
    );
  } else {
    await sql("update client_accounts set name = $1 where client_id = $2 and scope = $3", [name, clientId, viewer.scope]);
  }
  if (viewer.kind === "trainer" && body.assigned_trainer_id !== undefined) {
    const assigned = await resolveAssignedTrainer(viewer, body.assigned_trainer_id);
    if ("error" in assigned && assigned.error) return assigned.error;
    const assignedId = "id" in assigned ? assigned.id : null;
    const coachId = await coachIdForTrainer(viewer.scope, assignedId);
    await sql(
      "update clients set assigned_trainer_id = $1, coach_id = coalesce($2, coach_id) where id = $3 and scope = $4",
      [assignedId, coachId, clientId, viewer.scope],
    );
    const statusRow = await sqlOne<{ status: string }>("select status from clients where id = $1", [clientId]);
    await syncClientGroupMembership(viewer.scope, clientId, assignedId, statusRow?.status ?? "active");
  }
  const saved = await loadProfile(viewer, clientId);
  if (!saved) return notFound("Client not found");
  return json(profilePayload(saved));
}

async function listCustomMeasurements(viewer: Viewer, url: URL) {
  if (viewer.kind !== "client" || !viewer.clientId) {
    return json({ error: "Client access required" }, 403);
  }
  const rows = await sql<Record<string, unknown>>(
    `select id, name, unit, value, logged_on
     from client_custom_measurements
     where client_id = $1
     order by logged_on, name`,
    [viewer.clientId],
  );
  void url;
  return json(rows.map((row) => ({ ...row, logged_on: dateOnly(row.logged_on) })));
}

async function addCustomMeasurement(viewer: Viewer, body: Record<string, unknown>) {
  if (viewer.kind !== "client" || !viewer.clientId) {
    return json({ error: "Client access required" }, 403);
  }
  const name = str(body.name).trim();
  const unit = str(body.unit).trim();
  const value = optionalNum(body.value);
  if (!name) return badRequest("Measurement name is required");
  if (value === null) return badRequest("Measurement value is required");
  await sql(
    `insert into client_custom_measurements (id, client_id, name, unit, value, logged_on)
     values ($1,$2,$3,$4,$5,$6::date)`,
    [randomUUID(), viewer.clientId, name.slice(0, 80), unit.slice(0, 24), value, str(body.logged_on) || studioToday()],
  );
  return json({ ok: true }, 201);
}

const TRAINER_MEASURE_FIELDS = [
  "weight",
  "body_fat_pct",
  "chest_in",
  "waist_in",
  "belly_button_in",
  "under_belly_button_in",
  "hips_in",
  "upper_thigh_in",
] as const;

type TrainerMeasureField = (typeof TRAINER_MEASURE_FIELDS)[number];
type PreviousValue = { value: number; logged_on: string; source: "trainer" | "body_stats" };

function trainerOnly(viewer: Viewer) {
  if (viewer.kind !== "trainer") {
    return json({ error: "Trainer measurements are only available to trainers" }, 403);
  }
  return null;
}

function computedMasses(weight: number | null, bodyFat: number | null) {
  if (weight == null || bodyFat == null) return { lean_mass: null, fat_mass: null };
  const fat = Math.round(weight * (bodyFat / 100) * 10) / 10;
  const lean = Math.round((weight - fat) * 10) / 10;
  return { lean_mass: lean, fat_mass: fat };
}

function serializeTrainerMeasurement(row: Record<string, unknown>) {
  return {
    ...row,
    logged_on: dateOnly(row.logged_on),
    weight: optionalNum(row.weight),
    body_fat_pct: optionalNum(row.body_fat_pct),
    lean_mass: optionalNum(row.lean_mass),
    fat_mass: optionalNum(row.fat_mass),
    chest_in: optionalNum(row.chest_in),
    waist_in: optionalNum(row.waist_in),
    belly_button_in: optionalNum(row.belly_button_in),
    under_belly_button_in: optionalNum(row.under_belly_button_in),
    hips_in: optionalNum(row.hips_in),
    upper_thigh_in: optionalNum(row.upper_thigh_in),
  };
}

async function previousTrainerValues(clientId: string, excludeId?: string) {
  const trainerRows = await sql<Record<string, unknown>>(
    `select * from trainer_measurements
     where client_id = $1 and ($2::uuid is null or id <> $2::uuid)
     order by logged_on desc, created_at desc`,
    [clientId, excludeId || null],
  );
  const bodyRows = await sql<Record<string, unknown>>(
    `select * from body_stats where client_id = $1 order by logged_on desc, id desc`,
    [clientId],
  );
  const previous: Partial<Record<TrainerMeasureField, PreviousValue>> = {};
  for (const field of TRAINER_MEASURE_FIELDS) {
    const trainerHit = trainerRows.find((row) => optionalNum(row[field]) != null);
    if (trainerHit) {
      previous[field] = {
        value: optionalNum(trainerHit[field]) as number,
        logged_on: dateOnly(trainerHit.logged_on),
        source: "trainer",
      };
      continue;
    }
    const bodyHit = bodyRows.find((row) => optionalNum(row[field]) != null);
    if (bodyHit) {
      previous[field] = {
        value: optionalNum(bodyHit[field]) as number,
        logged_on: dateOnly(bodyHit.logged_on),
        source: "body_stats",
      };
    }
  }
  return previous;
}

async function listTrainerMeasurements(viewer: Viewer, url: URL) {
  const denied = trainerOnly(viewer);
  if (denied) return denied;
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const excludeId = url.searchParams.get("excludeId") || undefined;
  const rows = await sql<Record<string, unknown>>(
    `select * from trainer_measurements
     where client_id = $1
     order by logged_on desc, created_at desc`,
    [clientId],
  );
  return json({
    entries: rows.map(serializeTrainerMeasurement),
    previous: await previousTrainerValues(clientId, excludeId),
  });
}

async function saveTrainerMeasurement(viewer: Viewer, body: Record<string, unknown>, id?: string) {
  const denied = trainerOnly(viewer);
  if (denied) return denied;
  const existing = id
    ? await sqlOne<Record<string, unknown>>(
        `select tm.* from trainer_measurements tm
         join clients c on c.id = tm.client_id
         where tm.id = $1 and c.scope = $2`,
        [id, viewer.scope],
      )
    : null;
  if (id && !existing) return notFound("Trainer measurement not found");
  const clientId = existing ? String(existing.client_id) : str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const day = str(body.logged_on) || (existing ? dateOnly(existing.logged_on) : studioToday());
  const weight = optionalNum(body.weight);
  const bodyFat = optionalNum(body.body_fat_pct);
  const masses = computedMasses(weight, bodyFat);
  const method = str(body.body_fat_method).slice(0, 40);
  const values = [
    day,
    weight,
    bodyFat,
    method,
    masses.lean_mass,
    masses.fat_mass,
    optionalNum(body.chest_in),
    optionalNum(body.waist_in),
    optionalNum(body.belly_button_in),
    optionalNum(body.under_belly_button_in),
    optionalNum(body.hips_in),
    optionalNum(body.upper_thigh_in),
    str(body.notes).slice(0, 2000),
  ];
  if (existing) {
    await sql(
      `update trainer_measurements set
         logged_on = $2::date,
         weight = $3,
         body_fat_pct = $4,
         body_fat_method = $5,
         lean_mass = $6,
         fat_mass = $7,
         chest_in = $8,
         waist_in = $9,
         belly_button_in = $10,
         under_belly_button_in = $11,
         hips_in = $12,
         upper_thigh_in = $13,
         notes = $14,
         updated_at = now()
       where id = $1`,
      [id, ...values],
    );
    return json({ ok: true, id });
  }
  const nextId = randomUUID();
  await sql(
    `insert into trainer_measurements (
       id, client_id, trainer_id, recorded_by_name, logged_on, weight, body_fat_pct, body_fat_method,
       lean_mass, fat_mass, chest_in, waist_in, belly_button_in, under_belly_button_in, hips_in, upper_thigh_in, notes
     ) values ($1,$2,$3,$4,$5::date,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
    [nextId, clientId, viewer.sub, viewer.name, ...values],
  );
  return json({ ok: true, id: nextId }, 201);
}

async function deleteTrainerMeasurement(viewer: Viewer, id: string) {
  const denied = trainerOnly(viewer);
  if (denied) return denied;
  const existing = await sqlOne<{ id: string; client_id: string }>(
    `select tm.id, tm.client_id from trainer_measurements tm
     join clients c on c.id = tm.client_id
     where tm.id = $1 and c.scope = $2`,
    [id, viewer.scope],
  );
  if (!existing) return notFound("Trainer measurement not found");
  const client = await clientInScope(viewer, existing.client_id);
  if (!client) return notFound("Client not found");
  await sql("delete from trainer_measurements where id = $1", [id]);
  return json({ ok: true });
}

async function getStats(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const rows = await sql<Record<string, unknown>>(
    "select * from body_stats where client_id = $1 order by logged_on, id",
    [clientId],
  );
  return json(rows.map((row) => ({ ...row, logged_on: dateOnly(row.logged_on) })));
}

async function addStat(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const day = str(body.logged_on) || studioToday();
  const weight = optionalNum(body.weight);
  const bodyFat = optionalNum(body.body_fat_pct);
  const muscle = optionalNum(body.skeletal_muscle_mass);
  const chest = optionalNum(body.chest_in);
  const waist = optionalNum(body.waist_in);
  const belly = optionalNum(body.belly_button_in);
  const underBelly = optionalNum(body.under_belly_button_in);
  const hips = optionalNum(body.hips_in);
  const thigh = optionalNum(body.upper_thigh_in);
  const existing = await sqlOne<{ id: string }>(
    "select id from body_stats where client_id = $1 and logged_on = $2::date order by id desc limit 1",
    [clientId, day],
  );
  if (existing) {
    await sql(
      `update body_stats set
         weight = coalesce($1, weight),
         body_fat_pct = coalesce($2, body_fat_pct),
         skeletal_muscle_mass = coalesce($3, skeletal_muscle_mass),
         notes = case when $4 = '' then notes else $4 end,
         chest_in = coalesce($5, chest_in),
         waist_in = coalesce($6, waist_in),
         belly_button_in = coalesce($7, belly_button_in),
         under_belly_button_in = coalesce($8, under_belly_button_in),
         hips_in = coalesce($9, hips_in),
         upper_thigh_in = coalesce($10, upper_thigh_in)
       where id = $11`,
      [weight, bodyFat, muscle, str(body.notes), chest, waist, belly, underBelly, hips, thigh, existing.id],
    );
    await sql(
      "delete from body_stats where client_id = $1 and logged_on = $2::date and id <> $3",
      [clientId, day, existing.id],
    );
    if (viewer.kind === "client") {
      await notifyTrainersOfClientLog(clientId, "measurements", { loggedOn: day });
    }
  } else {
    await sql(
      `insert into body_stats (
         id, client_id, logged_on, weight, body_fat_pct, skeletal_muscle_mass, notes,
         chest_in, waist_in, belly_button_in, under_belly_button_in, hips_in, upper_thigh_in
       ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [randomUUID(), clientId, day, weight, bodyFat, muscle, str(body.notes), chest, waist, belly, underBelly, hips, thigh],
    );
    if (viewer.kind === "client") {
      await notifyTrainersOfClientLog(clientId, "measurements", { loggedOn: day });
    }
  }
  return json({ ok: true });
}

function microParams(source: Record<string, unknown>) {
  return [
    num(source.fiber),
    num(source.sodium_mg),
    num(source.sugar),
    num(source.saturated_fat),
    num(source.cholesterol_mg),
    num(source.potassium_mg),
    num(source.calcium_mg),
    num(source.iron_mg),
    num(source.vitamin_d_mcg),
  ];
}

function optionalWatch(value: unknown): number | null {
  if (value === null || value === "") return null;
  return num(value);
}

function optionalAmount(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const next = num(value);
  return next > 0 ? next : null;
}

function optionalNum(value: unknown): number | null {
  if (value === "" || value === undefined || value === null) return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

async function getPhotos(viewer: Viewer, url: URL) {
  const clientId = await resolveClientId(viewer, url);
  if (!clientId) return badRequest("Choose a client");
  const rows = await sql<Record<string, unknown>>(
    "select id, client_id, logged_on, caption, media_id, angle, file_name from progress_photos where client_id = $1 order by logged_on desc, angle",
    [clientId],
  );
  return json(rows.map((row) => ({ ...row, logged_on: dateOnly(row.logged_on) })));
}

async function addPhoto(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const mediaId = str(body.media_id) || null;
  if (mediaId) {
    const media = await sqlOne<{ id: string; uploaded_by: string | null }>(
      "select id, uploaded_by from media where id = $1 and scope = $2",
      [mediaId, viewer.scope],
    );
    if (!media) return notFound("Photo not found");
    if (viewer.kind === "client" && media.uploaded_by !== viewer.sub) {
      return notFound("Photo not found");
    }
  }
  const angle = str(body.angle).trim().toLowerCase();
  await sql(
    "insert into progress_photos (id, client_id, logged_on, caption, media_id, angle) values ($1,$2,$3,$4,$5,$6)",
    [
      randomUUID(),
      clientId,
      str(body.logged_on) || studioToday(),
      str(body.caption),
      mediaId,
      angle === "front" || angle === "side" || angle === "back" ? angle : "",
    ],
  );
  return json({ ok: true });
}

async function getMessages(viewer: Viewer, url: URL) {
  const clientId = viewer.kind === "client" ? viewer.clientId ?? null : url.searchParams.get("clientId");
  if (clientId) {
    const client = await clientInScope(viewer, clientId);
    if (!client) return notFound("Client not found");
    await markThreadReadFor(viewer, clientId);
    if (viewer.kind === "trainer") {
      await sql(
        "update messages set read_at = now() where client_id = $1 and sender_role = 'client' and read_at is null",
        [clientId],
      );
    }
    const messages = await sql(
      "select * from messages where client_id = $1 order by created_at",
      [clientId],
    );
    return json({ client, messages });
  }
  const threadFilter = trainerFilterClause(viewer, undefined, 2);
  const threads = await sql(
    `select c.id, c.name, c.coach_id, co.name as coach_name,
            (select body from messages m where m.client_id = c.id order by created_at desc limit 1) as last_body,
            (select created_at from messages m where m.client_id = c.id order by created_at desc limit 1) as last_at,
            (select count(*) from messages m
              left join message_thread_reads r
                on r.client_id = c.id and r.viewer_kind = 'trainer' and r.viewer_id = $${threadFilter.params.length + 2}
              where m.client_id = c.id and m.sender_role = 'client'
                and (r.last_read_at is null or m.created_at > r.last_read_at)) as unread
     from clients c
     left join coaches co on co.id = c.coach_id
     where c.scope = $1
     ${threadFilter.sql}
     order by last_at desc nulls last, c.name`,
    [viewer.scope, ...threadFilter.params, viewer.sub],
  );
  return json({ threads });
}

async function markThreadReadFor(viewer: Viewer, clientId: string) {
  await sql(
    `insert into message_thread_reads (viewer_kind, viewer_id, client_id, last_read_at)
     values ($1,$2,$3, now())
     on conflict (viewer_kind, viewer_id, client_id) do update set last_read_at = now()`,
    [viewer.kind === "client" ? "client" : "trainer", viewer.sub, clientId],
  );
}

async function markThreadRead(viewer: Viewer, clientId: string) {
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  await markThreadReadFor(viewer, clientId);
  return json({ ok: true });
}

async function getUnreadMessages(viewer: Viewer) {
  if (viewer.kind === "client") {
    const clientId = viewer.clientId ?? "";
    if (!clientId) return badRequest("Choose a client");
    const rows = await sql<{
      id: string;
      body: string;
      sender_name: string;
      created_at: string;
    }>(
      `select m.id, m.body, m.sender_name, m.created_at
       from messages m
       left join message_thread_reads r
         on r.client_id = m.client_id and r.viewer_kind = 'client' and r.viewer_id = $2
       where m.client_id = $1 and m.sender_role = 'coach'
         and (r.last_read_at is null or m.created_at > r.last_read_at)
       order by m.created_at desc`,
      [clientId, viewer.sub],
    );
    const friendUnread = await friendUnreadFor(clientId);
    const pending = await pendingFriendRequestCount(clientId);
    const notices = await unseenFriendNotices(clientId);
    const acceptedUnseen = notices.filter((notice) => notice.kind === "accepted").length;
    const coachLatest = rows[0] ?? null;
    const friendLatest = friendUnread[0] ?? null;
    const latestFriendIsNewer =
      friendLatest && (!coachLatest || String(friendLatest.created_at) > String(coachLatest.created_at));
    const group = await groupUnreadLatest(viewer);
    const unread = rows.length + friendUnread.length + pending + acceptedUnseen + group.unread;
    const messageLatest = latestFriendIsNewer
      ? {
          message_id: friendLatest.id,
          client_id: clientId,
          friend_id: friendLatest.friend_id,
          name: friendLatest.name,
          preview: friendLatest.preview,
          created_at: friendLatest.created_at,
        }
      : coachLatest
        ? {
            message_id: coachLatest.id,
            client_id: clientId,
            name: coachLatest.sender_name,
            preview: coachLatest.body.slice(0, 140),
            created_at: coachLatest.created_at,
          }
        : null;
    const currentLatest = group.latest && (!messageLatest || String(group.latest.created_at) > String(messageLatest.created_at))
      ? group.latest
      : messageLatest;
    const notice = notices[0] ?? null;
    const noticeIsNewer = notice && (!currentLatest || stamp(notice.created_at) > stamp(currentLatest.created_at));
    return json({
      unread,
      pending_requests: pending,
      threads: rows.length
        ? [{ client_id: clientId, name: coachLatest?.sender_name ?? "Coach", unread: rows.length, preview: coachLatest?.body ?? "" }]
        : [],
      latest: noticeIsNewer
        ? {
            message_id: notice.id,
            client_id: clientId,
            friend_id: notice.other_client_id,
            kind: notice.kind === "accepted" ? "friend_accepted" : "friend_request",
            name: notice.name,
            preview: notice.kind === "accepted" ? `${notice.name} accepted your friend request` : `${notice.name} sent you a friend request`,
            alerted: Boolean(notice.alerted_at),
            created_at: notice.created_at,
          }
        : currentLatest,
    });
  }

  const filter = trainerFilterClause(viewer, undefined, 3);
  const threads = await sql<{
    client_id: string;
    name: string;
    unread: string;
    preview: string | null;
    message_id: string | null;
    created_at: string | null;
  }>(
    `select c.id as client_id, c.name,
            count(m.id)::text as unread,
            (array_agg(m.body order by m.created_at desc))[1] as preview,
            (array_agg(m.id order by m.created_at desc))[1] as message_id,
            max(m.created_at) as created_at
     from clients c
     join messages m on m.client_id = c.id and m.sender_role = 'client'
     left join message_thread_reads r
       on r.client_id = c.id and r.viewer_kind = 'trainer' and r.viewer_id = $2
     where c.scope = $1
       ${filter.sql}
       and (r.last_read_at is null or m.created_at > r.last_read_at)
     group by c.id, c.name
     order by max(m.created_at) desc`,
    [viewer.scope, viewer.sub, ...filter.params],
  );
  const group = await groupUnreadLatest(viewer);
  const notices = await unseenTrainerNotices(viewer.sub);
  const unread = threads.reduce((sum, row) => sum + Number(row.unread), 0) + group.unread + notices.length;
  const top = threads[0];
  const groupIsNewer = group.latest && (!top?.created_at || String(group.latest.created_at) > String(top.created_at));
  const messageLatest = groupIsNewer
    ? group.latest
    : top
      ? {
          message_id: top.message_id,
          client_id: top.client_id,
          name: top.name,
          preview: (top.preview ?? "").slice(0, 140),
          created_at: top.created_at,
        }
      : null;
  const notice = notices[0] ?? null;
  const noticeIsNewer = notice && (!messageLatest || String(notice.created_at) > String(messageLatest.created_at));
  return json({
    unread,
    threads: threads.map((row) => ({
      client_id: row.client_id,
      name: row.name,
      unread: Number(row.unread),
      preview: row.preview ?? "",
    })),
    latest: noticeIsNewer
      ? {
          message_id: notice.id,
          client_id: notice.client_id,
          kind: notice.kind,
          name: notice.name,
          preview: notice.body,
          href: notice.href,
          created_at: notice.created_at,
        }
      : messageLatest,
  });
}

async function markTrainerNotice(viewer: Viewer, noticeId: string) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  await markTrainerNoticeSeen(viewer.sub, noticeId);
  return json({ ok: true });
}

async function sendMessage(viewer: Viewer, body: Record<string, unknown>) {
  const clientId = viewer.kind === "client" ? viewer.clientId ?? "" : str(body.client_id);
  const client = await clientInScope(viewer, clientId);
  if (!client) return notFound("Client not found");
  const text = str(body.body);
  if (!text) return badRequest("Message cannot be empty");
  if (text.length > 4000) return badRequest("Message is too long");
  const senderRole = viewer.kind === "client" || str(body.sender_role) === "client" ? "client" : "coach";
  const coach = await sqlOne<{ name: string }>("select name from coaches where id = $1", [
    client.coach_id,
  ]);
  await sql(
    `insert into messages (id, client_id, coach_id, sender_role, sender_name, body)
     values ($1,$2,$3,$4,$5,$6)`,
    [
      randomUUID(),
      clientId,
      client.coach_id,
      senderRole,
      senderRole === "client" ? client.name : coach?.name ?? "Coach",
      text,
    ],
  );
  return json({ ok: true });
}

function clientOnly(viewer: Viewer) {
  if (viewer.kind !== "client" || !viewer.clientId) return json({ error: "Client access required" }, 403);
  return null;
}

type FriendCard = {
  id: string;
  friendship_id: string;
  name: string;
  avatar_media_id: string | null;
};

async function listFriends(viewer: Viewer) {
  const denied = clientOnly(viewer);
  if (denied) return denied;
  const clientId = viewer.clientId!;
  const friends = await sql<FriendCard & { unread: string }>(
    `select c.id, f.id as friendship_id, c.name, c.avatar_media_id,
            (select count(*)::text from friend_messages m
              left join friend_thread_reads r on r.friendship_id = f.id and r.client_id = $1
              where m.friendship_id = f.id and m.sender_client_id <> $1
                and (r.last_read_at is null or m.created_at > r.last_read_at)) as unread
     from client_friendships f
     join clients c on c.id = case when f.requester_id = $1 then f.addressee_id else f.requester_id end
     where f.scope = $2 and f.status = 'accepted' and (f.requester_id = $1 or f.addressee_id = $1)
     order by c.name`,
    [clientId, viewer.scope],
  );
  const incoming = await sql<FriendCard>(
    `select c.id, f.id as friendship_id, c.name, c.avatar_media_id
     from client_friendships f
     join clients c on c.id = f.requester_id
     where f.scope = $2 and f.status = 'pending' and f.addressee_id = $1
     order by f.created_at desc`,
    [clientId, viewer.scope],
  );
  const outgoing = await sql<FriendCard>(
    `select c.id, f.id as friendship_id, c.name, c.avatar_media_id
     from client_friendships f
     join clients c on c.id = f.addressee_id
     where f.scope = $2 and f.status = 'pending' and f.requester_id = $1
     order by f.created_at desc`,
    [clientId, viewer.scope],
  );
  return json({
    friends: friends.map((row) => ({ ...row, unread: Number(row.unread) })),
    incoming,
    outgoing,
    pending_requests: incoming.length,
  });
}

async function searchFriendClients(viewer: Viewer, url: URL) {
  const denied = clientOnly(viewer);
  if (denied) return denied;
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  if (!q || !q.includes("@")) return json([]);
  const rows = await sql<{ id: string; name: string; avatar_media_id: string | null; status: string | null; requester_id: string | null }>(
    `select c.id, c.name, c.avatar_media_id, f.status, f.requester_id
     from clients c
     left join client_accounts a on a.client_id = c.id and a.scope = c.scope
     left join client_friendships f
       on f.scope = c.scope
      and least(f.requester_id, f.addressee_id) = least(c.id, $1::uuid)
      and greatest(f.requester_id, f.addressee_id) = greatest(c.id, $1::uuid)
     where c.scope = $2 and c.id <> $1 and c.status = 'active'
       and (lower(c.email) = $3 or lower(a.email) = $3)
     limit 1`,
    [viewer.clientId, viewer.scope, q],
  );
  return json(
    rows.map((row) => ({
      id: row.id,
      name: row.name,
      avatar_media_id: row.avatar_media_id,
      relationship:
        row.status === "accepted"
          ? "friends"
          : row.status === "pending" && row.requester_id === viewer.clientId
            ? "outgoing"
            : row.status === "pending"
              ? "incoming"
              : "none",
    })),
  );
}

async function sendFriendRequest(viewer: Viewer, body: Record<string, unknown>) {
  const denied = clientOnly(viewer);
  if (denied) return denied;
  const clientId = viewer.clientId!;
  const otherId = str(body.client_id);
  if (!otherId) return badRequest("Choose a client");
  if (otherId === clientId) return badRequest("You cannot send a friend request to yourself");
  const other = await sqlOne<{ id: string }>("select id from clients where id = $1 and scope = $2", [otherId, viewer.scope]);
  if (!other) return notFound("Client not found");
  const existing = await sqlOne<{ id: string; requester_id: string; status: string }>(
    `select id, requester_id, status from client_friendships
     where scope = $1
       and least(requester_id, addressee_id) = least($2::uuid, $3::uuid)
       and greatest(requester_id, addressee_id) = greatest($2::uuid, $3::uuid)`,
    [viewer.scope, clientId, otherId],
  );
  if (existing?.status === "accepted") return badRequest("You are already friends");
  if (existing?.status === "pending" && existing.requester_id === clientId) return badRequest("Friend request already sent");
  if (existing?.status === "pending" && existing.requester_id === otherId) {
    await sql("update client_friendships set status = 'accepted', responded_at = now() where id = $1", [existing.id]);
    await noteFriendAccepted(existing.id, otherId, clientId);
    return json({ id: existing.id, status: "accepted" });
  }
  const id = randomUUID();
  await sql(
    `insert into client_friendships (id, scope, requester_id, addressee_id, status)
     values ($1,$2,$3,$4,'pending')`,
    [id, viewer.scope, clientId, otherId],
  );
  await noteFriendRequest(id, otherId, clientId);
  return json({ id, status: "pending" }, 201);
}

async function friendshipForClient(viewer: Viewer, friendshipId: string) {
  return sqlOne<{ id: string; requester_id: string; addressee_id: string; status: string }>(
    `select id, requester_id, addressee_id, status from client_friendships
     where id = $1 and scope = $2 and (requester_id = $3 or addressee_id = $3)`,
    [friendshipId, viewer.scope, viewer.clientId],
  );
}

async function respondFriendRequest(viewer: Viewer, friendshipId: string, action: "accept" | "decline") {
  const denied = clientOnly(viewer);
  if (denied) return denied;
  const row = await friendshipForClient(viewer, friendshipId);
  if (!row || row.status !== "pending" || row.addressee_id !== viewer.clientId) return notFound("Friend request not found");
  if (action === "decline") {
    await sql("delete from client_friendships where id = $1", [friendshipId]);
    return json({ ok: true });
  }
  await sql("update client_friendships set status = 'accepted', responded_at = now() where id = $1", [friendshipId]);
  await noteFriendAccepted(friendshipId, row.requester_id, viewer.clientId!);
  return json({ ok: true, status: "accepted" });
}

async function cancelFriendRequest(viewer: Viewer, friendshipId: string) {
  const denied = clientOnly(viewer);
  if (denied) return denied;
  const row = await friendshipForClient(viewer, friendshipId);
  if (!row || row.status !== "pending" || row.requester_id !== viewer.clientId) return notFound("Friend request not found");
  await sql("delete from client_friendships where id = $1", [friendshipId]);
  return json({ ok: true });
}

async function acceptedFriendship(viewer: Viewer, friendId: string) {
  if (!viewer.clientId || friendId === viewer.clientId) return null;
  return sqlOne<{ id: string; name: string; avatar_media_id: string | null }>(
    `select f.id, c.name, c.avatar_media_id
     from client_friendships f
     join clients c on c.id = $2
     where f.scope = $3 and f.status = 'accepted'
       and least(f.requester_id, f.addressee_id) = least($1::uuid, $2::uuid)
       and greatest(f.requester_id, f.addressee_id) = greatest($1::uuid, $2::uuid)`,
    [viewer.clientId, friendId, viewer.scope],
  );
}

async function getFriendMessages(viewer: Viewer, friendId: string) {
  const denied = clientOnly(viewer);
  if (denied) return denied;
  const friendship = await acceptedFriendship(viewer, friendId);
  if (!friendship) return json({ error: "You can only chat with accepted friends" }, 403);
  await markFriendRead(viewer.clientId!, friendship.id);
  const messages = await sql<{ id: string; sender_client_id: string; body: string; created_at: string; sender_name: string }>(
    `select m.id, m.sender_client_id, m.body, m.created_at, c.name as sender_name
     from friend_messages m
     join clients c on c.id = m.sender_client_id
     where m.friendship_id = $1
     order by m.created_at`,
    [friendship.id],
  );
  return json({
    friend: { id: friendId, name: friendship.name, avatar_media_id: friendship.avatar_media_id },
    messages: messages.map((message) => ({
      ...message,
      mine: message.sender_client_id === viewer.clientId,
    })),
  });
}

async function sendFriendMessage(viewer: Viewer, friendId: string, body: Record<string, unknown>) {
  const denied = clientOnly(viewer);
  if (denied) return denied;
  const friendship = await acceptedFriendship(viewer, friendId);
  if (!friendship) return json({ error: "You can only chat with accepted friends" }, 403);
  const text = str(body.body);
  if (!text) return badRequest("Message cannot be empty");
  if (text.length > 4000) return badRequest("Message is too long");
  await sql(
    `insert into friend_messages (id, friendship_id, sender_client_id, body)
     values ($1,$2,$3,$4)`,
    [randomUUID(), friendship.id, viewer.clientId, text],
  );
  return json({ ok: true });
}

async function markFriendRead(clientId: string, friendshipId: string) {
  await sql(
    `insert into friend_thread_reads (client_id, friendship_id, last_read_at)
     values ($1,$2, now())
     on conflict (client_id, friendship_id) do update set last_read_at = now()`,
    [clientId, friendshipId],
  );
}

async function markFriendThreadRead(viewer: Viewer, friendId: string) {
  const denied = clientOnly(viewer);
  if (denied) return denied;
  const friendship = await acceptedFriendship(viewer, friendId);
  if (!friendship) return json({ error: "You can only chat with accepted friends" }, 403);
  await markFriendRead(viewer.clientId!, friendship.id);
  return json({ ok: true });
}

async function removeFriend(viewer: Viewer, friendId: string) {
  const denied = clientOnly(viewer);
  if (denied) return denied;
  const friendship = await acceptedFriendship(viewer, friendId);
  if (!friendship) return notFound("Friend not found");
  await sql("delete from client_friendships where id = $1", [friendship.id]);
  return json({ ok: true });
}

async function noteFriendRequest(friendshipId: string, addresseeId: string, requesterId: string) {
  await sql(
    `insert into friend_request_notices (id, client_id, friendship_id, other_client_id, kind)
     values ($1,$2,$3,$4,'incoming')
     on conflict (client_id, friendship_id, kind) do nothing`,
    [randomUUID(), addresseeId, friendshipId, requesterId],
  );
}

async function noteFriendAccepted(friendshipId: string, requesterId: string, addresseeId: string) {
  await sql(
    `update friend_request_notices
     set seen_at = coalesce(seen_at, now())
     where friendship_id = $1 and kind = 'incoming'`,
    [friendshipId],
  );
  await sql(
    `insert into friend_request_notices (id, client_id, friendship_id, other_client_id, kind)
     values ($1,$2,$3,$4,'accepted')
     on conflict (client_id, friendship_id, kind) do nothing`,
    [randomUUID(), requesterId, friendshipId, addresseeId],
  );
}

function stamp(value: unknown) {
  if (value instanceof Date) return value.toISOString();
  const text = String(value ?? "");
  const parsed = Date.parse(text);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : text;
}

async function unseenFriendNotices(clientId: string) {
  return sql<{
    id: string;
    kind: "incoming" | "accepted";
    other_client_id: string;
    name: string;
    created_at: string;
    alerted_at: string | null;
  }>(
    `select n.id, n.kind, n.other_client_id, c.name, n.created_at, n.alerted_at
     from friend_request_notices n
     join clients c on c.id = n.other_client_id
     join client_friendships f on f.id = n.friendship_id
     where n.client_id = $1 and n.seen_at is null
       and (
         (n.kind = 'incoming' and f.status = 'pending' and f.addressee_id = $1)
         or (n.kind = 'accepted' and f.status = 'accepted')
       )
     order by n.created_at desc`,
    [clientId],
  );
}

async function markFriendNotice(viewer: Viewer, noticeId: string, field: "alerted" | "seen") {
  const denied = clientOnly(viewer);
  if (denied) return denied;
  if (field === "alerted") {
    await sql(
      `update friend_request_notices
       set alerted_at = coalesce(alerted_at, now())
       where id = $1 and client_id = $2`,
      [noticeId, viewer.clientId],
    );
  } else {
    await sql(
      `update friend_request_notices
       set seen_at = coalesce(seen_at, now())
       where id = $1 and client_id = $2`,
      [noticeId, viewer.clientId],
    );
  }
  return json({ ok: true });
}

async function markFriendNoticesSeen(viewer: Viewer, body: Record<string, unknown>) {
  const denied = clientOnly(viewer);
  if (denied) return denied;
  const kind = str(body.kind);
  const friendId = str(body.friend_id);
  if (kind !== "incoming" && kind !== "accepted") return badRequest("Choose a notice type");
  if (kind === "accepted" && friendId) {
    await sql(
      `update friend_request_notices
       set seen_at = coalesce(seen_at, now())
       where client_id = $1 and kind = 'accepted' and other_client_id = $2 and seen_at is null`,
      [viewer.clientId, friendId],
    );
  } else {
    await sql(
      `update friend_request_notices
       set seen_at = coalesce(seen_at, now())
       where client_id = $1 and kind = $2 and seen_at is null`,
      [viewer.clientId, kind],
    );
  }
  return json({ ok: true });
}

async function pendingFriendRequestCount(clientId: string) {
  const row = await sqlOne<{ n: string }>(
    "select count(*)::text as n from client_friendships where addressee_id = $1 and status = 'pending'",
    [clientId],
  );
  return Number(row?.n ?? 0);
}

async function friendUnreadFor(clientId: string) {
  return sql<{ id: string; friend_id: string; name: string; preview: string; created_at: string; unread: number }>(
    `select m.id, c.id as friend_id, c.name, m.body as preview, m.created_at,
            count(*) over (partition by f.id)::int as unread
     from client_friendships f
     join clients c on c.id = case when f.requester_id = $1 then f.addressee_id else f.requester_id end
     join friend_messages m on m.friendship_id = f.id and m.sender_client_id <> $1
     left join friend_thread_reads r on r.friendship_id = f.id and r.client_id = $1
     where f.status = 'accepted'
       and (f.requester_id = $1 or f.addressee_id = $1)
       and (r.last_read_at is null or m.created_at > r.last_read_at)
     order by m.created_at desc`,
    [clientId],
  );
}

async function visibleGroupThreads(viewer: Viewer) {
  await ensureTrainerGroups(viewer.scope);
  if (viewer.kind === "client") {
    if (!viewer.clientId) return [];
    return sql<{ id: string; name: string; trainer_id: string }>(
      `select g.id, g.name, g.trainer_id
       from trainer_group_threads g
       join trainer_group_members m on m.thread_id = g.id and m.member_kind = 'client' and m.member_id = $1
       join clients c on c.id = m.member_id
       where g.scope = $2 and c.status = 'active'`,
      [viewer.clientId, viewer.scope],
    );
  }
  if (isManagerRole(viewer.role)) {
    return sql<{ id: string; name: string; trainer_id: string }>(
      "select id, name, trainer_id from trainer_group_threads where scope = $1 order by name",
      [viewer.scope],
    );
  }
  return sql<{ id: string; name: string; trainer_id: string }>(
    "select id, name, trainer_id from trainer_group_threads where scope = $1 and trainer_id = $2",
    [viewer.scope, viewer.sub],
  );
}

async function groupThreadForViewer(viewer: Viewer, threadId: string) {
  const threads = await visibleGroupThreads(viewer);
  return threads.find((thread) => thread.id === threadId) ?? null;
}

async function listGroupThreads(viewer: Viewer) {
  const threads = await visibleGroupThreads(viewer);
  const viewerKind = viewer.kind === "client" ? "client" : "trainer";
  const viewerId = viewer.kind === "client" ? viewer.clientId ?? "" : viewer.sub;
  const result = [];
  for (const thread of threads) {
    const last = await sqlOne<{ body: string; created_at: string }>(
      "select body, created_at from trainer_group_messages where thread_id = $1 order by created_at desc limit 1",
      [thread.id],
    );
    const unread = await sqlOne<{ n: string }>(
      `select count(*)::text as n
       from trainer_group_messages m
       left join trainer_group_reads r
         on r.thread_id = m.thread_id and r.viewer_kind = $2 and r.viewer_id = $3
       where m.thread_id = $1
         and not (m.sender_kind = $2 and m.sender_id = $3)
         and (r.last_read_at is null or m.created_at > r.last_read_at)`,
      [thread.id, viewerKind, viewerId],
    );
    result.push({
      id: thread.id,
      name: thread.name,
      last_body: last?.body ?? null,
      unread: Number(unread?.n ?? 0),
    });
  }
  return json({ threads: result });
}

async function getGroupMessages(viewer: Viewer, threadId: string) {
  const thread = await groupThreadForViewer(viewer, threadId);
  if (!thread) return json({ error: "You cannot open this group chat" }, 403);
  await markGroupRead(viewer, threadId);
  const messages = await sql(
    `select id, sender_name, sender_role, body, created_at,
            (sender_kind = $2 and sender_id = $3) as mine
     from trainer_group_messages
     where thread_id = $1
     order by created_at`,
    [threadId, viewer.kind === "client" ? "client" : "trainer", viewer.kind === "client" ? viewer.clientId : viewer.sub],
  );
  return json({ thread, messages });
}

async function sendGroupMessage(viewer: Viewer, threadId: string, body: Record<string, unknown>) {
  const thread = await groupThreadForViewer(viewer, threadId);
  if (!thread) return json({ error: "You cannot post in this group chat" }, 403);
  const text = str(body.body);
  if (!text) return badRequest("Message cannot be empty");
  if (text.length > 4000) return badRequest("Message is too long");
  const senderKind = viewer.kind === "client" ? "client" : "trainer";
  const senderId = viewer.kind === "client" ? viewer.clientId ?? "" : viewer.sub;
  const senderRole = viewer.kind === "client" ? "client" : isManagerRole(viewer.role) ? "manager" : "trainer";
  await sql(
    `insert into trainer_group_messages (id, thread_id, sender_kind, sender_id, sender_name, sender_role, body)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [randomUUID(), threadId, senderKind, senderId, viewer.name, senderRole, text],
  );
  return json({ ok: true });
}

async function markGroupRead(viewer: Viewer, threadId: string) {
  await sql(
    `insert into trainer_group_reads (thread_id, viewer_kind, viewer_id, last_read_at)
     values ($1,$2,$3, now())
     on conflict (thread_id, viewer_kind, viewer_id) do update set last_read_at = now()`,
    [threadId, viewer.kind === "client" ? "client" : "trainer", viewer.kind === "client" ? viewer.clientId : viewer.sub],
  );
}

async function markGroupThreadRead(viewer: Viewer, threadId: string) {
  const thread = await groupThreadForViewer(viewer, threadId);
  if (!thread) return json({ error: "You cannot open this group chat" }, 403);
  await markGroupRead(viewer, threadId);
  return json({ ok: true });
}

async function groupUnreadLatest(viewer: Viewer) {
  const threads = await visibleGroupThreads(viewer);
  const viewerKind = viewer.kind === "client" ? "client" : "trainer";
  const viewerId = viewer.kind === "client" ? viewer.clientId ?? "" : viewer.sub;
  let unread = 0;
  let latest: { message_id: string; group_id: string; name: string; preview: string; created_at: string } | null = null;
  for (const thread of threads) {
    const rows = await sql<{ id: string; body: string; sender_name: string; created_at: string }>(
      `select m.id, m.body, m.sender_name, m.created_at
       from trainer_group_messages m
       left join trainer_group_reads r
         on r.thread_id = m.thread_id and r.viewer_kind = $2 and r.viewer_id = $3
       where m.thread_id = $1
         and not (m.sender_kind = $2 and m.sender_id = $3)
         and (r.last_read_at is null or m.created_at > r.last_read_at)
       order by m.created_at desc`,
      [thread.id, viewerKind, viewerId],
    );
    unread += rows.length;
    const top = rows[0];
    if (top && (!latest || String(top.created_at) > String(latest.created_at))) {
      latest = {
        message_id: top.id,
        group_id: thread.id,
        name: thread.name,
        preview: `${top.sender_name}: ${top.body}`.slice(0, 140),
        created_at: top.created_at,
      };
    }
  }
  return { unread, latest };
}

function quoteCheckout(body: Record<string, unknown>) {
  const plan = str(body.plan) === "yearly" ? "yearly" : "monthly";
  const promo = str(body.promo_code).toUpperCase();
  const state = str(body.buyer_state).toUpperCase();
  const monthly = promo === "DEC39" ? 3900 : 4900;
  const subtotal = plan === "yearly" ? 29900 : monthly;
  const wa = state === "WA";
  const tax = wa ? Math.round(subtotal * WA_TAX_RATE) : 0;
  return json({
    plan,
    promo_applied: promo === "DEC39" && plan === "monthly",
    promo_code: promo || null,
    subtotal_cents: subtotal,
    tax_cents: tax,
    total_cents: subtotal + tax,
    tax_rate: wa ? WA_TAX_RATE : 0,
    tax_label: wa
      ? "Estimated WA sales tax · Spokane Valley 9.0%"
      : "WA sales tax · $0 for out-of-state buyers",
    stripe_ready: true,
  });
}

async function completeCheckout(viewer: Viewer, body: Record<string, unknown>) {
  const programId = str(body.program_id);
  const program = await sqlOne("select id from programs where id = $1 and scope = $2", [
    programId,
    viewer.scope,
  ]);
  if (!program) return notFound("Program not found");
  const name = str(body.buyer_name);
  const email = str(body.buyer_email);
  const state = str(body.buyer_state).toUpperCase();
  if (!name || !email || state.length !== 2) return badRequest("Name, email, and state are required");
  const quoteResponse = quoteCheckout(body);
  const quote = (await quoteResponse.json()) as {
    plan: string;
    subtotal_cents: number;
    tax_cents: number;
    total_cents: number;
    tax_label: string;
  };
  const id = randomUUID();
  await sql(
    `insert into checkout_orders (id, scope, program_id, buyer_name, buyer_email, buyer_state, plan, promo_code, subtotal_cents, tax_cents, total_cents, tax_label, status)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'pay_at_studio')`,
    [
      id,
      viewer.scope,
      programId,
      name,
      email,
      state,
      quote.plan,
      str(body.promo_code).toUpperCase() || null,
      quote.subtotal_cents,
      quote.tax_cents,
      quote.total_cents,
      quote.tax_label,
    ],
  );
  return json({ order_id: id, ...quote, status: "pay_at_studio" });
}

async function markCheckoutPaid(viewer: Viewer, orderId: string) {
  if (viewer.kind !== "trainer" || !isManagerRole(viewer.role)) {
    return json({ error: "Manager access required" }, 403);
  }
  const order = await sqlOne<{ id: string; status: string }>(
    "select id, status from checkout_orders where id = $1 and scope = $2",
    [orderId, viewer.scope],
  );
  if (!order) return notFound("Order not found");
  await sql("update checkout_orders set status = 'paid' where id = $1 and scope = $2", [orderId, viewer.scope]);
  return json({ order_id: orderId, status: "paid" });
}

async function uploadMedia(request: Request, viewer: Viewer) {
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return badRequest("Choose a file");
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = sniffMediaType(bytes);
  if (!mime) {
    return badRequest("Upload a JPEG, PNG, GIF, WebP, MP4, WebM, or QuickTime file");
  }
  const image = mime.startsWith("image/");
  const maxBytes = image ? 5 * 1024 * 1024 : 6 * 1024 * 1024;
  if (bytes.length > maxBytes) {
    return json({ error: image ? "Images must be 5 MB or smaller" : "Videos must be 6 MB or smaller" }, 413);
  }
  if (viewer.kind === "client") {
    const usage = await sqlOne<{ files: string; bytes: string; recent: string }>(
      `select count(*)::text as files,
              coalesce(sum(octet_length(bytes)), 0)::text as bytes,
              count(*) filter (where created_at > now() - interval '1 hour')::text as recent
       from media
       where scope = $1 and uploaded_by = $2`,
      [viewer.scope, viewer.sub],
    );
    if (Number(usage?.recent ?? 0) >= 10) {
      return json({ error: "Upload limit reached. Try again in an hour." }, 429);
    }
    if (Number(usage?.files ?? 0) >= 500 || Number(usage?.bytes ?? 0) + bytes.length > 250 * 1024 * 1024) {
      return json({ error: "This account has reached its photo storage limit." }, 413);
    }
  }
  const id = randomUUID();
  await sql(
    "insert into media (id, scope, mime, filename, bytes, uploaded_by) values ($1,$2,$3,$4,$5,$6)",
    [id, viewer.scope, mime, file.name.slice(0, 180), bytes, viewer.sub],
  );
  return json({ id, mime, filename: file.name }, 201);
}
