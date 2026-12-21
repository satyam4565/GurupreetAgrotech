"use server";

import { redirect } from "next/navigation";
import { toActionError, homeFor, requireUser } from "@/lib/auth/guards";
import { createSession, currentTokenHash, destroySession, getClientIp, getSessionUser } from "@/lib/auth/session";
import { acceptInvitation, authenticate, changePassword, registerCustomer, updateProfile } from "@/lib/services/accounts";
import type { ActionResult } from "@/lib/validation/schemas";

/** Only same-site relative paths may be used as post-login destinations. */
function safeNext(next: unknown, role: "ADMIN" | "CUSTOMER"): string {
  if (typeof next === "string" && /^\/[a-zA-Z0-9\-_/]*$/.test(next) && !next.startsWith("//")) {
    const area = role === "ADMIN" ? "/admin" : "/portal";
    if (next === area || next.startsWith(area + "/")) return next;
  }
  return homeFor(role);
}

export async function loginAction(input: unknown, next?: string): Promise<ActionResult> {
  try {
    const user = await authenticate(input, await getClientIp());
    await createSession(user);
    return { ok: true, redirectTo: safeNext(next, user.role) };
  } catch (err) {
    return toActionError(err);
  }
}

export async function registerAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await registerCustomer(input, await getClientIp());
    await createSession(user);
    return { ok: true, redirectTo: "/portal" };
  } catch (err) {
    return toActionError(err);
  }
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function acceptInviteAction(token: string, input: unknown): Promise<ActionResult> {
  try {
    const user = await acceptInvitation(token, input, await getClientIp());
    await createSession(user);
    return { ok: true, redirectTo: "/admin" };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (user.role !== "CUSTOMER") return { ok: false, error: "Only customers have a business profile." };
    await updateProfile(user.id, input, await getClientIp());
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function changePasswordAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await getSessionUser();
    if (!user) return { ok: false, error: "Please sign in again." };
    await changePassword(user.id, input, await currentTokenHash(), await getClientIp());
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}
