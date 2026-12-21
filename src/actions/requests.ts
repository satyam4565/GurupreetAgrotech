"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin, assertCustomer, toActionError } from "@/lib/auth/guards";
import { getClientIp } from "@/lib/auth/session";
import {
  decisionApproveSchema,
  decisionInfoSchema,
  decisionRejectSchema,
} from "@/lib/validation/schemas";
import { decideRequest, deleteDraft, removeAttachment, saveDraft, submitRequest } from "@/lib/services/requests";
import type { ActionResult } from "@/lib/validation/schemas";
import { z } from "zod";

async function customerActor() {
  const u = await assertCustomer();
  return { id: u.id, name: u.name, ip: await getClientIp() };
}
async function adminActor() {
  const u = await assertAdmin();
  return { id: u.id, name: u.name, ip: await getClientIp() };
}

export async function saveDraftAction(
  input: unknown,
  requestId?: string,
): Promise<ActionResult<{ id: string; reference: string }>> {
  try {
    const actor = await customerActor();
    const data = await saveDraft(actor, input, requestId);
    revalidatePath("/portal", "layout");
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function submitRequestAction(requestId: string, confirm: boolean): Promise<ActionResult<{ reference: string; resubmitted: boolean }>> {
  try {
    const actor = await customerActor();
    const data = await submitRequest(actor, z.string().min(1).parse(requestId), confirm === true);
    revalidatePath("/portal", "layout");
    revalidatePath("/admin", "layout");
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function deleteDraftAction(requestId: string): Promise<ActionResult> {
  try {
    await deleteDraft(await customerActor(), z.string().min(1).parse(requestId));
    revalidatePath("/portal", "layout");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function removeAttachmentAction(attachmentId: string): Promise<ActionResult> {
  try {
    await removeAttachment(await customerActor(), z.string().min(1).parse(attachmentId));
    revalidatePath("/portal", "layout");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

// ── Admin decisions ─────────────────────────────────────────

async function afterDecision() {
  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
}

export async function approveRequestAction(input: unknown): Promise<ActionResult<{ authorizationNumber: string | null }>> {
  try {
    const actor = await adminActor();
    const v = decisionApproveSchema.parse(input);
    const r = await decideRequest(actor, v.requestId, { type: "APPROVE", comment: v.comment });
    await afterDecision();
    return { ok: true, data: { authorizationNumber: r.authorizationNumber } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function rejectRequestAction(input: unknown): Promise<ActionResult> {
  try {
    const actor = await adminActor();
    const v = decisionRejectSchema.parse(input);
    await decideRequest(actor, v.requestId, { type: "REJECT", reason: v.reason });
    await afterDecision();
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function requestInfoAction(input: unknown): Promise<ActionResult> {
  try {
    const actor = await adminActor();
    const v = decisionInfoSchema.parse(input);
    await decideRequest(actor, v.requestId, { type: "REQUEST_INFO", message: v.message });
    await afterDecision();
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}
