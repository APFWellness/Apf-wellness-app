import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "@/lib/db";

export const INACTIVE_ACCOUNT_MESSAGE =
  "Your account is currently inactive. Please contact APF Wellness to reactivate.";

export async function ensureTrainerGroups(scope: string) {
  const trainers = await sql<{ id: string; name: string }>(
    "select id, name from trainer_accounts where scope = $1",
    [scope],
  );
  for (const trainer of trainers) {
    const existing = await sqlOne<{ id: string }>(
      "select id from trainer_group_threads where scope = $1 and trainer_id = $2",
      [scope, trainer.id],
    );
    const threadId = existing?.id ?? randomUUID();
    if (!existing) {
      await sql(
        "insert into trainer_group_threads (id, scope, trainer_id, name) values ($1,$2,$3,$4)",
        [threadId, scope, trainer.id, `${trainer.name}'s Group`],
      );
    } else {
      await sql("update trainer_group_threads set name = $1 where id = $2", [`${trainer.name}'s Group`, threadId]);
    }
    await sql(
      `insert into trainer_group_members (thread_id, member_kind, member_id)
       values ($1,'trainer',$2)
       on conflict do nothing`,
      [threadId, trainer.id],
    );
  }

  const clients = await sql<{ id: string; assigned_trainer_id: string | null; status: string }>(
    "select id, assigned_trainer_id, status from clients where scope = $1",
    [scope],
  );
  for (const client of clients) {
    await syncClientGroupMembership(scope, client.id, client.assigned_trainer_id, client.status);
  }
}

export async function syncClientGroupMembership(
  scope: string,
  clientId: string,
  assignedTrainerId: string | null,
  status = "active",
) {
  await sql(
    `delete from trainer_group_members
     where member_kind = 'client' and member_id = $1
       and thread_id in (select id from trainer_group_threads where scope = $2)`,
    [clientId, scope],
  );
  if (!assignedTrainerId || status !== "active") return;
  const thread = await sqlOne<{ id: string }>(
    "select id from trainer_group_threads where scope = $1 and trainer_id = $2",
    [scope, assignedTrainerId],
  );
  if (!thread) {
    const trainer = await sqlOne<{ name: string }>(
      "select name from trainer_accounts where id = $1 and scope = $2",
      [assignedTrainerId, scope],
    );
    if (!trainer) return;
    const threadId = randomUUID();
    await sql(
      "insert into trainer_group_threads (id, scope, trainer_id, name) values ($1,$2,$3,$4)",
      [threadId, scope, assignedTrainerId, `${trainer.name}'s Group`],
    );
    await sql(
      `insert into trainer_group_members (thread_id, member_kind, member_id)
       values ($1,'trainer',$2)
       on conflict do nothing`,
      [threadId, assignedTrainerId],
    );
    await sql(
      `insert into trainer_group_members (thread_id, member_kind, member_id)
       values ($1,'client',$2)
       on conflict do nothing`,
      [threadId, clientId],
    );
    return;
  }
  await sql(
    `insert into trainer_group_members (thread_id, member_kind, member_id)
     values ($1,'client',$2)
     on conflict do nothing`,
    [thread.id, clientId],
  );
}

export async function clientIsActive(clientId: string) {
  const row = await sqlOne<{ status: string }>("select status from clients where id = $1", [clientId]);
  return !row || row.status === "active";
}
