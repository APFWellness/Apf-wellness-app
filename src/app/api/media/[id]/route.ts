import { requireViewer, notFound } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { ensureScope } from "@/lib/scope";
import { clientFromRequest, trainerFromRequest } from "@/lib/trainer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await ensureScope(viewer.scope);
  const trainer = await trainerFromRequest(request, viewer.scope);
  const client = trainer ? null : await clientFromRequest(request, viewer.scope);
  if (!trainer && !client) return Response.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await context.params;
  const row = await sqlOne<{ mime: string; bytes: Buffer | Uint8Array; filename: string }>(
    "select mime, bytes, filename from media where id = $1 and scope = $2",
    [id, viewer.scope],
  );
  if (!row) return notFound("Media not found");
  const bytes = row.bytes instanceof Uint8Array ? row.bytes : new Uint8Array(row.bytes);
  return new Response(Buffer.from(bytes), {
    headers: {
      "content-type": row.mime,
      "cache-control": "private, no-store",
      "content-disposition": `inline; filename="${row.filename.replace(/"/g, "")}"`,
    },
  });
}
