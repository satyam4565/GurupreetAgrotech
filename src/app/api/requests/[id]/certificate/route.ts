import { getSessionUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { buildCertificate } from "@/lib/pdf/certificate";
import { contentDisposition } from "@/lib/storage/files";
import { notFound, privateFileHeaders } from "@/lib/http";
import { ServiceError } from "@/lib/auth/guards";

export const runtime = "nodejs";

/**
 * Downloads the certificate. Allowed for the owning customer or an admin, and
 * only when the request is APPROVED (buildCertificate re-checks that itself).
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return notFound();
  const { id } = await params;
  const r = await db.saleAuthorizationRequest.findUnique({ where: { id }, select: { customerId: true, status: true } });
  if (!r || (user.role !== "ADMIN" && r.customerId !== user.id)) return notFound();
  if (r.status !== "APPROVED") {
    return new Response("A certificate is available only for approved requests.", { status: 409, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const { bytes, filename } = await buildCertificate(id);
    const inline = new URL(req.url).searchParams.get("view") === "1";
    return new Response(new Uint8Array(bytes), {
      headers: privateFileHeaders("application/pdf", contentDisposition(inline ? "inline" : "attachment", filename), bytes.length),
    });
  } catch (err) {
    if (err instanceof ServiceError) return new Response(err.message, { status: 409 });
    console.error("[certificate]", err);
    return new Response("Could not generate the certificate.", { status: 500 });
  }
}
