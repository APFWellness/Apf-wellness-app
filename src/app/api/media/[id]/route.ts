import { requireViewer, notFound } from "@/lib/auth";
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
           )`,
        [id, viewer.scope, client!.client_id],
      );
  if (!row) return notFound("Media not found");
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
