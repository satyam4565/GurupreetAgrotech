import { getSessionUser } from "@/lib/auth/session";
import { getApplicationResume } from "@/lib/services/careers";
import { contentDisposition, readStored } from "@/lib/storage/files";
import { notFound, privateFileHeaders } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") return notFound();
  const { id } = await params;
  const a = await getApplicationResume(id);
  if (!a) return notFound();
  try {
    const bytes = await readStored(a.resumeKey);
    return new Response(new Uint8Array(bytes), {
      headers: privateFileHeaders(a.resumeMime, contentDisposition("attachment", a.resumeName), bytes.length),
    });
  } catch {
    return notFound();
  }
}
