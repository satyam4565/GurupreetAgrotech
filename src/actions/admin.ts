"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin, toActionError } from "@/lib/auth/guards";
import { getClientIp } from "@/lib/auth/session";
import {
  inviteAdminSchema,
  pageContentSchema,
  settingsSchema,
  type ActionResult,
} from "@/lib/validation/schemas";
import { createInvitation, revokeInvitation, setUserActive } from "@/lib/services/accounts";
import { savePage, updateSettings } from "@/lib/services/settings";
import { saveProduct, setProductStatus, removeProductImage, setProductImage } from "@/lib/services/products";
import { saveJob, setJobStatus } from "@/lib/services/careers";
import { updateApplication, setContactStatus } from "@/lib/services/careers";
import { markAllRead, markRead } from "@/lib/services/notifications";
import { getSessionUser } from "@/lib/auth/session";
import { ServiceError } from "@/lib/auth/guards";
import { storeFile, validateUpload, IMAGE_KINDS, deleteStored } from "@/lib/storage/files";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/services/audit";

const id = z.string().min(1).max(64);

export async function inviteAdminAction(input: unknown): Promise<ActionResult<{ link: string }>> {
  try {
    const admin = await assertAdmin();
    const { email } = inviteAdminSchema.parse(input);
    const { link } = await createInvitation(admin, email, await getClientIp());
    revalidatePath("/admin/settings");
    return { ok: true, data: { link } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function revokeInvitationAction(invitationId: string): Promise<ActionResult> {
  try {
    const admin = await assertAdmin();
    await revokeInvitation(admin, id.parse(invitationId));
    revalidatePath("/admin/settings");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function setUserActiveAction(userId: string, active: boolean): Promise<ActionResult> {
  try {
    const admin = await assertAdmin();
    await setUserActive(admin, id.parse(userId), active === true, await getClientIp());
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateSettingsAction(input: unknown): Promise<ActionResult> {
  try {
    const admin = await assertAdmin();
    await updateSettings(admin.id, settingsSchema.parse(input), await getClientIp());
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function savePageAction(input: unknown): Promise<ActionResult> {
  try {
    const admin = await assertAdmin();
    await savePage(admin.id, pageContentSchema.parse(input), await getClientIp());
    revalidatePath("/privacy");
    revalidatePath("/terms");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function saveProductAction(input: unknown, productId?: string): Promise<ActionResult<{ id: string }>> {
  try {
    const admin = await assertAdmin();
    const p = await saveProduct(admin, input, productId ? id.parse(productId) : undefined, await getClientIp());
    revalidatePath("/", "layout");
    return { ok: true, data: { id: p.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function setProductStatusAction(productId: string, status: string): Promise<ActionResult> {
  try {
    const admin = await assertAdmin();
    const s = z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]).parse(status);
    await setProductStatus(admin, id.parse(productId), s, await getClientIp());
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function uploadProductImageAction(productId: string, form: FormData): Promise<ActionResult> {
  try {
    const admin = await assertAdmin();
    const file = form.get("image");
    if (!(file instanceof File)) throw new ServiceError("Choose an image to upload.");
    await setProductImage(admin, id.parse(productId), { name: file.name, buffer: Buffer.from(await file.arrayBuffer()) });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function removeProductImageAction(productId: string): Promise<ActionResult> {
  try {
    const admin = await assertAdmin();
    await removeProductImage(admin, id.parse(productId));
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function uploadLogoAction(form: FormData): Promise<ActionResult> {
  try {
    const admin = await assertAdmin();
    const file = form.get("logo");
    if (!(file instanceof File)) throw new ServiceError("Choose a logo image (PNG or JPG).");
    const check = validateUpload({ name: file.name, buffer: Buffer.from(await file.arrayBuffer()) }, IMAGE_KINDS, 2 * 1024 * 1024);
    if (!check.ok) throw new ServiceError(check.error);
    const key = await storeFile("media", check.file);
    const old = await db.companySettings.findUnique({ where: { id: "singleton" } });
    await db.companySettings.upsert({
      where: { id: "singleton" },
      create: { id: "singleton", logoKey: key, logoMime: check.file.mime },
      update: { logoKey: key, logoMime: check.file.mime },
    });
    await deleteStored(old?.logoKey);
    await writeAudit(db, { actorId: admin.id, action: "settings.logo", entityType: "CompanySettings", entityId: "singleton" });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function saveJobAction(input: unknown, jobId?: string): Promise<ActionResult<{ id: string }>> {
  try {
    const admin = await assertAdmin();
    const j = await saveJob(admin, input, jobId ? id.parse(jobId) : undefined, await getClientIp());
    revalidatePath("/careers");
    revalidatePath("/admin/jobs");
    return { ok: true, data: { id: j.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function setJobStatusAction(jobId: string, status: string): Promise<ActionResult> {
  try {
    const admin = await assertAdmin();
    await setJobStatus(admin, id.parse(jobId), z.enum(["OPEN", "CLOSED"]).parse(status));
    revalidatePath("/careers");
    revalidatePath("/admin/jobs");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateApplicationAction(applicationId: string, input: { status?: string; adminNotes?: string }): Promise<ActionResult> {
  try {
    const admin = await assertAdmin();
    const data = z
      .object({
        status: z.enum(["NEW", "REVIEWING", "SHORTLISTED", "REJECTED"]).optional(),
        adminNotes: z.string().max(2000).optional(),
      })
      .parse(input);
    await updateApplication(admin, id.parse(applicationId), data);
    revalidatePath("/admin/applications");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function setContactStatusAction(messageId: string, status: string): Promise<ActionResult> {
  try {
    const admin = await assertAdmin();
    await setContactStatus(admin, id.parse(messageId), z.enum(["NEW", "READ", "RESOLVED"]).parse(status));
    revalidatePath("/admin/messages");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

// ── Notifications (both roles, own notifications only) ─────────

export async function markNotificationReadAction(notificationId: string): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  await markRead(user.id, id.parse(notificationId));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  await markAllRead(user.id);
  revalidatePath("/", "layout");
  return { ok: true };
}
