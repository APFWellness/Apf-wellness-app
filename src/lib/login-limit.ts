import { sql, sqlOne } from "./db";

const MAX_FAILURES = 8;
const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;

type AttemptRow = {
  failed_count: number;
  window_started_at: string | Date;
  locked_until: string | Date | null;
};

export async function loginLocked(scope: string, role: string, email: string): Promise<boolean> {
  const row = await sqlOne<AttemptRow>(
    "select failed_count, window_started_at, locked_until from auth_login_attempts where scope = $1 and role = $2 and email = $3",
    [scope, role, email],
  );
  if (!row?.locked_until) return false;
  return new Date(row.locked_until).getTime() > Date.now();
}

export async function recordLoginFailure(scope: string, role: string, email: string): Promise<void> {
  const row = await sqlOne<AttemptRow>(
    "select failed_count, window_started_at, locked_until from auth_login_attempts where scope = $1 and role = $2 and email = $3",
    [scope, role, email],
  );
  const now = Date.now();
  if (!row || now - new Date(row.window_started_at).getTime() > WINDOW_MS) {
    await sql(
      `insert into auth_login_attempts (scope, role, email, failed_count, window_started_at, locked_until)
       values ($1,$2,$3,1,now(),null)
       on conflict (scope, role, email) do update set failed_count = 1, window_started_at = now(), locked_until = null`,
      [scope, role, email],
    );
    return;
  }
  const next = Number(row.failed_count) + 1;
  const lockedUntil = next >= MAX_FAILURES ? new Date(now + LOCK_MS).toISOString() : null;
  await sql(
    `update auth_login_attempts
     set failed_count = $4, locked_until = $5
     where scope = $1 and role = $2 and email = $3`,
    [scope, role, email, next, lockedUntil],
  );
}

export async function clearLoginFailures(scope: string, role: string, email: string): Promise<void> {
  await sql("delete from auth_login_attempts where scope = $1 and role = $2 and email = $3", [
    scope,
    role,
    email,
  ]);
}
