"use server";

import { toActionError } from "@/lib/auth/guards";
import { getClientIp } from "@/lib/auth/session";
import { submitApplication, submitContact } from "@/lib/services/careers";
import { consume, waitMessage } from "@/lib/auth/rate-limit";
import { verifyAuthorization, type PublicVerification } from "@/lib/services/verification";
import type { ActionResult } from "@/lib/validation/schemas";

export async function contactAction(input: unknown): Promise<ActionResult> {
  try {
    await submitContact(input, await getClientIp());
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function applyAction(form: FormData): Promise<ActionResult<{ jobTitle: string }>> {
  try {
    const file = form.get("resume");
    const resume = file instanceof File && file.size > 0 ? { name: file.name, buffer: Buffer.from(await file.arrayBuffer()) } : null;
    const input = {
      jobId: String(form.get("jobId") ?? ""),
      applicantName: String(form.get("applicantName") ?? ""),
      email: String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      coverNote: String(form.get("coverNote") ?? ""),
    };
    const r = await submitApplication(input, resume, await getClientIp());
    return { ok: true, data: { jobTitle: r.jobTitle } };
  } catch (err) {
    return toActionError(err);
  }
}

/** Public lookup, rate limited so authorization numbers cannot be enumerated. */
export async function verifyAction(reference: string): Promise<ActionResult<PublicVerification>> {
  try {
    const limit = await consume(`verify:ip:${await getClientIp()}`, 30, 10 * 60);
    if (!limit.allowed) return { ok: false, error: waitMessage(limit) };
    return { ok: true, data: await verifyAuthorization(String(reference).slice(0, 60)) };
  } catch (err) {
    return toActionError(err);
  }
}
