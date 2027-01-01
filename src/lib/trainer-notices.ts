import { randomUUID } from "node:crypto";
import { isManagerRole } from "@/lib/client-access";
import { dateOnly, formatStudioDate } from "@/lib/dates";
import { sql, sqlOne } from "@/lib/db";

const DEBOUNCE_MINUTES = 5;

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "Client";
}

async function recipients(clientId: string) {
  const client = await sqlOne<{ assigned_trainer_id: string | null; scope: string }>(
    "select assigned_trainer_id, scope from clients where id = $1",
    [clientId],
  );
  if (!client) return [];
  if (client.assigned_trainer_id) return [client.assigned_trainer_id];
  const managers = await sql<{ id: string; role: string }>(
    "select id, role from trainer_accounts where scope = $1",
    [client.scope],
  );
  return managers.filter((row) => isManagerRole(row.role)).map((row) => row.id);
}

export async function notifyTrainersOfClientLog(
  clientId: string,
  kind: "measurements" | "check_in",
  detail: { loggedOn: string; submissionId?: string },
) {
  const client = await sqlOne<{ name: string }>("select name from clients where id = $1", [clientId]);
  if (!client) return;
  const name = firstName(client.name);
  const date = formatStudioDate(detail.loggedOn);
  const body = kind === "measurements" ? `${name} logged new measurements` : `${name} submitted a check-in`;
  const href =
    kind === "measurements"
      ? `/coach/clients/${clientId}?tab=stats`
      : `/coach/clients/${clientId}?tab=checkins&submission=${detail.submissionId ?? ""}`;
  const preview = `${body} · ${date}`;
  for (const trainerId of await recipients(clientId)) {
    const recent = await sqlOne<{ id: string }>(
      `select id from trainer_client_notices
       where trainer_id = $1 and client_id = $2 and kind = $3 and seen_at is null
         and created_at > now() - ($4 || ' minutes')::interval
       order by created_at desc
       limit 1`,
      [trainerId, clientId, kind, String(DEBOUNCE_MINUTES)],
    );
    if (recent) {
      await sql(
        "update trainer_client_notices set body = $1, href = $2, created_at = now() where id = $3",
        [preview, href, recent.id],
      );
      continue;
    }
    await sql(
      `insert into trainer_client_notices (id, trainer_id, client_id, kind, body, href)
       values ($1,$2,$3,$4,$5,$6)`,
      [randomUUID(), trainerId, clientId, kind, preview, href],
    );
  }
}

export async function unseenTrainerNotices(trainerId: string) {
  return sql<{
    id: string;
    client_id: string;
    kind: "measurements" | "check_in";
    body: string;
    href: string;
    created_at: string;
    name: string;
  }>(
    `select n.id, n.client_id, n.kind, n.body, n.href, n.created_at::text as created_at, c.name
     from trainer_client_notices n
     join clients c on c.id = n.client_id
     where n.trainer_id = $1 and n.seen_at is null
     order by n.created_at desc`,
    [trainerId],
  );
}

export async function markTrainerNoticeSeen(trainerId: string, noticeId: string) {
  await sql(
    "update trainer_client_notices set seen_at = coalesce(seen_at, now()) where id = $1 and trainer_id = $2",
    [noticeId, trainerId],
  );
}

export function noticeDate(value: unknown) {
  return dateOnly(value);
}
