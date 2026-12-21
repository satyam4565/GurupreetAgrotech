import { assertCustomer } from "@/lib/auth/guards";
import { isSameOrigin } from "@/lib/auth/origin";
import { getClientIp } from "@/lib/auth/session";
import { addAttachment } from "@/lib/services/requests";
import { DOCUMENT_KINDS, validateUpload } from "@/lib/storage/files";
import { errorResponse, json } from "@/lib/http";
import { ServiceError } from "@/lib/auth/guards";
import { z } from "zod";

export const runtime = "nodejs";

const kindSchema = z.enum(["BILL", "INVOICE", "QUOTATION", "SUPPORTING"]);

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!isSameOrigin(req)) return json({ ok: false, error: "Cross-site request blocked." }, 403);
    const user = await assertCustomer();
    const { id } = await params;

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new ServiceError("No file received.");
    const kind = kindSchema.parse(form.get("kind") ?? "SUPPORTING");

    const check = validateUpload({ name: file.name, buffer: Buffer.from(await file.arrayBuffer()) }, DOCUMENT_KINDS);
    if (!check.ok) throw new ServiceError(check.error);

    const att = await addAttachment({ id: user.id, name: user.name, ip: await getClientIp() }, id, kind, check.file);
    return json({
      ok: true,
      attachment: { id: att.id, kind: att.kind, name: att.originalName, mime: att.mimeType, size: att.sizeBytes },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
