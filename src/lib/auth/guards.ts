import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { fieldErrorsOf } from "@/lib/validation/schemas";
import { getSessionUser, type AuthUser } from "@/lib/auth/session";
import type { Role } from "@/generated/prisma/enums";

/**
 * Data Access Layer guards. Every protected page, server action and route
 * handler calls one of these first — authorization is never left to the
 * browser, the proxy, or hidden UI.
 */

export class AuthError extends Error {
  constructor(
    public code: "UNAUTHENTICATED" | "FORBIDDEN",
    message?: string,
  ) {
    super(message ?? code);
  }
}

export function homeFor(role: Role): string {
  return role === "ADMIN" ? "/admin" : "/portal";
}

/** For pages/layouts: redirects instead of throwing. */
export async function requireUser(nextPath?: string): Promise<AuthUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  }
  return user;
}

export async function requireCustomer(): Promise<AuthUser> {
  const user = await requireUser("/portal");
  if (user.role !== "CUSTOMER") redirect(homeFor(user.role));
  return user;
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireUser("/admin");
  if (user.role !== "ADMIN") redirect(homeFor(user.role));
  return user;
}

/** For server actions and route handlers: throws AuthError instead of redirecting. */
export async function assertRole(role: Role): Promise<AuthUser> {
  const user = await getSessionUser();
  if (!user) throw new AuthError("UNAUTHENTICATED", "Please sign in to continue.");
  if (user.role !== role) throw new AuthError("FORBIDDEN", "You do not have permission to do that.");
  return user;
}

export const assertAdmin = () => assertRole("ADMIN");
export const assertCustomer = () => assertRole("CUSTOMER");

/** Converts thrown errors into the ActionResult shape used by the UI. */
export function toActionError(
  err: unknown,
): { ok: false; error: string; fieldErrors?: Record<string, string> } {
  if (err instanceof ZodError) {
    return {
      ok: false,
      error: "Please correct the highlighted fields.",
      fieldErrors: fieldErrorsOf(err),
    };
  }
  if (err instanceof AuthError) return { ok: false, error: err.message };
  if (err instanceof ServiceError) return { ok: false, error: err.message };
  console.error("[action error]", err);
  return { ok: false, error: "Something went wrong. Please try again." };
}

/** Expected business-rule failures (safe to show to the user). */
export class ServiceError extends Error {
  constructor(
    message: string,
    public code:
      | "NOT_FOUND"
      | "CONFLICT"
      | "INVALID_STATE"
      | "VALIDATION"
      | "LIMIT" = "VALIDATION",
  ) {
    super(message);
  }
}
