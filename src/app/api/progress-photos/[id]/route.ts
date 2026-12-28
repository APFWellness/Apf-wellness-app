import { readFile } from "node:fs/promises";
import { requireViewer, notFound } from "@/lib/auth";
import { trainerCanSeeClient } from "@/lib/client-access";
import { sqlOne } from "@/lib/db";
import { privateProgressPhotoPath } from "@/lib/private-progress-photo-path";
import { ensureScope } from "@/lib/scope";
import { clientFromRequest, trainerFromRequest } from "@/lib/trainer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    return await readProgressPhoto(request, context);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}

async function readProgressPhoto(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await ensureScope(viewer.scope);
  const trainer = await trainerFromRequest(request, viewer.scope);
  const client = trainer ? null : await clientFromRequest(request, viewer.scope);
  if (!trainer && !client) return Response.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await context.params;
  const row = await sqlOne<{ client_id: string; file_name: string | null; scope: string; assigned_trainer_id: string | null }>(
    `select p.client_id, p.file_name, c.scope, c.assigned_trainer_id
     from progress_photos p
     join clients c on c.id = p.client_id
     where p.id = $1 and c.scope = $2`,
    [id, viewer.scope],
  );
  if (!row?.file_name) return notFound("Photo not found");
  if (client && client.client_id !== row.client_id) {
    return Response.json({ error: "You can only view your own progress photos" }, { status: 403 });
  }
  if (trainer && !trainerCanSeeClient({ kind: "trainer", role: trainer.role, sub: trainer.id }, row)) {
    return Response.json({ error: "You cannot access this client" }, { status: 403 });
  }
  const filePath = privateProgressPhotoPath(row.file_name);
  if (!filePath) return notFound("Photo not found");
  const bytes = await readFile(filePath);
  return new Response(bytes, {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-disposition": "inline",
    },
  });
}
