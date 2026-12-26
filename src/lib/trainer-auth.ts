import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { sql, sqlOne } from "./db";

export const TRAINER_COOKIE = "apf_trainer_session";
export const CLIENT_COOKIE = "apf_client_session";

export type Trainer = {
  id: string;
  name: string;
  email: string;
  role: string;
  scope: string;
};

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const next = scryptSync(password, salt, 32);
  const prev = Buffer.from(hash, "hex");
  return prev.length === next.length && timingSafeEqual(prev, next);
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function readCookie(request: Request, name: string): string {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return "";
}

export function sessionCookie(token: string, maxAgeSeconds: number, cookie = TRAINER_COOKIE): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${cookie}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

export function clearSessionCookie(cookie = TRAINER_COOKIE): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${cookie}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export async function trainerFromRequest(request: Request, scope: string): Promise<Trainer | null> {
  const token = readCookie(request, TRAINER_COOKIE);
  if (!token) return null;
  const row = await sqlOne<Trainer>(
    `select t.id, t.name, t.email, t.role, t.scope
     from trainer_sessions s
     join trainer_accounts t on t.id = s.trainer_id
     where s.token_hash = $1 and s.expires_at > now() and t.scope = $2`,
    [hashToken(token), scope],
  );
  return row;
}

export async function createSession(trainerId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await sql(
    `insert into trainer_sessions (id, trainer_id, token_hash, expires_at)
     values ($1,$2,$3, now() + interval '14 days')`,
    [crypto.randomUUID(), trainerId, hashToken(token)],
  );
  return token;
}

export async function deleteSession(request: Request): Promise<void> {
  const token = readCookie(request, TRAINER_COOKIE);
  if (token) await sql("delete from trainer_sessions where token_hash = $1", [hashToken(token)]);
  const clientToken = readCookie(request, CLIENT_COOKIE);
  if (clientToken) await sql("delete from client_sessions where token_hash = $1", [hashToken(clientToken)]);
}

export type ClientAccount = {
  id: string;
  client_id: string;
  name: string;
  email: string;
  scope: string;
};

export async function clientFromRequest(request: Request, scope: string): Promise<ClientAccount | null> {
  const token = readCookie(request, CLIENT_COOKIE);
  if (!token) return null;
  return sqlOne<ClientAccount>(
    `select a.id, a.client_id, a.name, coalesce(a.email, '') as email, a.scope
     from client_sessions s
     join client_accounts a on a.id = s.client_account_id
     join clients c on c.id = a.client_id
     where s.token_hash = $1 and s.expires_at > now() and a.scope = $2 and c.status = 'active'`,
    [hashToken(token), scope],
  );
}

export async function createClientSession(accountId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await sql(
    `insert into client_sessions (id, client_account_id, token_hash, expires_at)
     values ($1,$2,$3, now() + interval '14 days')`,
    [crypto.randomUUID(), accountId, hashToken(token)],
  );
  return token;
}
