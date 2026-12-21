import { getSessionUser } from "@/lib/auth/session";
import { getAttachmentForUser } from "@/lib/services/requests";
import { contentDisposition, readStored } from "@/lib/storage/files";
import { notFound, privateFileHeaders } from "@/lib/http";

export const runtime = "nodejs";

/**
 * Authorized download of a request attachment. A customer can read only their
 * own; an admin can read any submitted request's. Everyone else — including
 * signed-out visitors — gets an identical 404.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return notFound();
  const { id } = await params;
  const att = await getAttachmentForUser(user, id);
  if (!att) return notFound();
  try {
    const bytes = await readStored(att.storageKey);
    const download = new URL(req.url).searchParams.get("download") === "1";
    return new Response(new Uint8Array(bytes), {
      headers: privateFileHeaders(att.mimeType, contentDisposition(download ? "attachment" : "inline", att.originalName), bytes.length),
    });
  } catch {
    return notFound();
  }
}
