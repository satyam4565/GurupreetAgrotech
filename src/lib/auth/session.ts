import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import type { Role } from "@/generated/prisma/enums";

export const SESSION_COOKIE = "ga_session";

/** Session lifetimes. Admin sessions are deliberately shorter. */
const TTL_MS: Record<Role, number> = {
  CUSTOMER: 7 * 24 * 60 * 60 * 1000,
  ADMIN: 12 * 60 * 60 * 1000,
};

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  profile: {
    phone: string;
    businessName: string;
    businessType: string;
    gstin: string | null;
    address: string;
    city: string;
    state: string;
    pincode: string;
  } | null;
};

export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function getClientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Creates a database session and sets the HttpOnly cookie. Call from actions only. */
export async function createSession(user: { id: string; role: Role }) {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + TTL_MS[user.role]);
  const h = await headers();
  await db.session.create({
    data: {
      id: hashToken(token),
      userId: user.id,
      expiresAt,
      userAgent: h.get("user-agent")?.slice(0, 250) ?? null,
      ip: (await getClientIp()).slice(0, 64),
    },
  });
  // Opportunistic cleanup of expired sessions.
  void db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => {});

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.session.deleteMany({ where: { id: hashToken(token) } });
  }
  jar.delete(SESSION_COOKIE);
}

/** Removes every session of a user (password change, deactivation). */
export async function destroyAllSessions(userId: string, exceptTokenHash?: string) {
  await db.session.deleteMany({
    where: { userId, ...(exceptTokenHash ? { id: { not: exceptTokenHash } } : {}) },
  });
}

export async function currentTokenHash(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? hashToken(token) : null;
}

/**
 * Resolves the signed-in user from the cookie. Never trusts anything the
 * browser sends except the opaque random token; role and active state always
 * come from the database. De-duplicated per request via React cache().
 */
export const getSessionUser = cache(async (): Promise<AuthUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length < 20 || token.length > 200) return null;

  const session = await db.session.findUnique({
    where: { id: hashToken(token) },
    include: { user: { include: { customerProfile: true } } },
  });
  if (!session) return null;
  if (session.expiresAt <= new Date() || !session.user.isActive) return null;

  const { user } = session;
  const p = user.customerProfile;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    profile: p
      ? {
          phone: p.phone,
          businessName: p.businessName,
          businessType: p.businessType,
          gstin: p.gstin,
          address: p.address,
          city: p.city,
          state: p.state,
          pincode: p.pincode,
        }
      : null,
  };
});
