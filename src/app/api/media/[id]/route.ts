import { requireViewer, notFound } from "@/lib/auth";
import { trainerCanSeeClient } from "@/lib/client-access";
import { sqlOne } from "@/lib/db";
import { isInlineMediaType, safeDownloadName } from "@/lib/media";
import { ensureScope } from "@/lib/scope";
import { clientFromRequest, trainerFromRequest } from "@/lib/trainer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    return await readMedia(request, context);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}

async function readMedia(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await ensureScope(viewer.scope);
  const trainer = await trainerFromRequest(request, viewer.scope);
  const client = trainer ? null : await clientFromRequest(request, viewer.scope);
  if (!trainer && !client) return Response.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await context.params;
  const row = trainer
    ? await sqlOne<{ mime: string; bytes: Buffer | Uint8Array; filename: string }>(
        "select mime, bytes, filename from media where id = $1 and scope = $2",
        [id, viewer.scope],
      )
    : await sqlOne<{ mime: string; bytes: Buffer | Uint8Array; filename: string }>(
        `select m.mime, m.bytes, m.filename
         from media m
         where m.id = $1 and m.scope = $2
           and (
             exists (select 1 from exercises e where e.media_id = m.id and e.scope = m.scope)
             or exists (
               select 1 from progress_photos p
               where p.media_id = m.id and p.client_id = $3
             )
             or exists (
               select 1 from clients c
               where c.avatar_media_id = m.id and c.scope = m.scope and c.id = $3
             )
             or exists (
               select 1 from client_friendships f
               join clients c on c.id = case when f.requester_id = $3 then f.addressee_id else f.requester_id end
               where c.avatar_media_id = m.id and c.scope = m.scope
                 and f.status = 'accepted'
                 and (f.requester_id = $3 or f.addressee_id = $3)
             )
           )`,
        [id, viewer.scope, client!.client_id],
      );
  if (!row) return notFound("Media not found");
  if (trainer) {
    const owner = await sqlOne<{ assigned_trainer_id: string | null }>(
      `select c.assigned_trainer_id
       from clients c
       where c.scope = $2
         and (
           c.avatar_media_id = $1
           or exists (select 1 from progress_photos p where p.media_id = $1 and p.client_id = c.id)
         )
       limit 1`,
      [id, viewer.scope],
    );
    if (owner && !trainerCanSeeClient({ kind: "trainer", role: trainer.role, sub: trainer.id }, owner)) {
      return Response.json({ error: "You cannot access this client" }, { status: 403 });
    }
  }
  const bytes = row.bytes instanceof Uint8Array ? row.bytes : new Uint8Array(row.bytes);
  const inline = isInlineMediaType(row.mime);
  return new Response(Buffer.from(bytes), {
    headers: {
      "content-type": inline ? row.mime : "application/octet-stream",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${safeDownloadName(row.filename)}"`,
    },
  });
}
