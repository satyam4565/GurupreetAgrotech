import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { ServiceError } from "@/lib/auth/guards";
import { getDummyHash, hashPassword, verifyPassword } from "@/lib/auth/password";
import { consume, isLimited, recordHit, resetLimit, waitMessage } from "@/lib/auth/rate-limit";
import { generateToken, hashToken } from "@/lib/auth/session";
import {
  acceptInviteSchema,
  changePasswordSchema,
  emailSchema,
  loginSchema,
  normalizePhone,
  profileFieldsSchema,
  registerSchema,
} from "@/lib/validation/schemas";
import { cleanText } from "@/lib/utils";
import { writeAudit } from "@/lib/services/audit";
import { notifyAdmins } from "@/lib/services/notifications";
import { getSettings } from "@/lib/services/settings";
import { sendEmails, type OutgoingEmail } from "@/lib/email";

const LOGIN_EMAIL_LIMIT = { limit: 5, windowSec: 15 * 60 };
const LOGIN_IP_LIMIT = { limit: 30, windowSec: 15 * 60 };
const INVITE_TTL_MS = 72 * 60 * 60 * 1000;

const emailKey = (email: string) => `login:email:${createHash("sha256").update(email).digest("hex").slice(0, 32)}`;
const ipKey = (ip: string) => `login:ip:${ip}`;

// ───────────────────────── customers ─────────────────────────

export async function registerCustomer(rawInput: unknown, ip: string) {
  const input = registerSchema.parse(rawInput);

  const limit = await consume(`register:ip:${ip}`, 8, 60 * 60);
  if (!limit.allowed) throw new ServiceError(waitMessage(limit), "LIMIT");

  const email = input.email;
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    throw new ServiceError("An account with this e-mail address already exists. Try signing in instead.", "CONFLICT");
  }

  const passwordHash = await hashPassword(input.password);
  const settings = await getSettings();

  let user;
  const emails: OutgoingEmail[] = [];
  try {
    user = await db.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: {
          email,
          passwordHash,
          name: cleanText(input.name),
          role: "CUSTOMER",
          customerProfile: {
            create: {
              phone: normalizePhone(input.phone),
              businessName: cleanText(input.businessName),
              businessType: input.businessType,
              gstin: input.gstin ? input.gstin.toUpperCase() : null,
              address: cleanText(input.address),
              city: cleanText(input.city),
              state: input.state,
              pincode: input.pincode,
            },
          },
        },
      });
      await writeAudit(tx, { actorId: u.id, action: "customer.register", entityType: "User", entityId: u.id, ip });
      if (settings.notifyAdminsOnNewCustomer) {
        emails.push(
          ...(await notifyAdmins(tx, {
            type: "NEW_CUSTOMER",
            title: "New customer registered",
            body: `${u.name} (${cleanText(input.businessName)}) has registered.`,
            href: `/admin/customers/${u.id}`,
          })),
        );
      }
      return u;
    });
  } catch (err) {
    // Unique-constraint race: two registrations with the same e-mail.
    if (err instanceof Error && /unique/i.test(err.message)) {
      throw new ServiceError("An account with this e-mail address already exists. Try signing in instead.", "CONFLICT");
    }
    throw err;
  }
  sendEmails(emails);
  return user;
}

/**
 * Verifies credentials with brute-force protection. Failure messages never say
 * whether the e-mail exists. Throws ServiceError on any failure.
 */
export async function authenticate(rawInput: unknown, ip: string) {
  const parsed = loginSchema.safeParse(rawInput);
  if (!parsed.success) throw new ServiceError("Enter your e-mail address and password.");
  const { email, password } = parsed.data;

  const eKey = emailKey(email);
  const iKey = ipKey(ip);
  const [byEmail, byIp] = await Promise.all([isLimited(eKey, LOGIN_EMAIL_LIMIT.limit), isLimited(iKey, LOGIN_IP_LIMIT.limit)]);
  const blocked = !byEmail.allowed ? byEmail : !byIp.allowed ? byIp : null;
  if (blocked) throw new ServiceError(waitMessage(blocked), "LIMIT");

  const user = await db.user.findUnique({ where: { email } });
  // Always run one Argon2 verification so timing does not reveal valid e-mails.
  const ok = await verifyPassword(user?.passwordHash ?? (await getDummyHash()), password);

  if (!user || !ok) {
    await Promise.all([recordHit(eKey, LOGIN_EMAIL_LIMIT.windowSec), recordHit(iKey, LOGIN_IP_LIMIT.windowSec)]);
    await writeAudit(db, {
      actorId: user?.id ?? null,
      action: "auth.login_failed",
      entityType: "User",
      entityId: user?.id ?? null,
      ip,
    });
    throw new ServiceError("Invalid e-mail or password.");
  }
  if (!user.isActive) {
    throw new ServiceError("This account has been deactivated. Please contact the company for help.");
  }

  await resetLimit(eKey);
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await writeAudit(db, { actorId: user.id, action: "auth.login", entityType: "User", entityId: user.id, ip });
  return user;
}

export async function updateProfile(userId: string, rawInput: unknown, ip?: string) {
  const input = profileFieldsSchema.parse(rawInput);
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { name: cleanText(input.name) } });
    await tx.customerProfile.update({
      where: { userId },
      data: {
        phone: normalizePhone(input.phone),
        businessName: cleanText(input.businessName),
        businessType: input.businessType,
        gstin: input.gstin ? input.gstin.toUpperCase() : null,
        address: cleanText(input.address),
        city: cleanText(input.city),
        state: input.state,
        pincode: input.pincode,
      },
    });
    await writeAudit(tx, { actorId: userId, action: "customer.update_profile", entityType: "User", entityId: userId, ip });
  });
}

export async function changePassword(userId: string, rawInput: unknown, keepSessionHash: string | null, ip?: string) {
  const input = changePasswordSchema.parse(rawInput);
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new ServiceError("Account not found.", "NOT_FOUND");
  const limit = await consume(`pwchange:${userId}`, 8, 15 * 60);
  if (!limit.allowed) throw new ServiceError(waitMessage(limit), "LIMIT");
  if (!(await verifyPassword(user.passwordHash, input.currentPassword))) {
    throw new ServiceError("Your current password is incorrect.");
  }
  const passwordHash = await hashPassword(input.newPassword);
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { passwordHash } });
    // Sign out every other device.
    await tx.session.deleteMany({
      where: { userId, ...(keepSessionHash ? { id: { not: keepSessionHash } } : {}) },
    });
    await writeAudit(tx, { actorId: userId, action: "auth.change_password", entityType: "User", entityId: userId, ip });
  });
}

// ───────────────────────── admin accounts ─────────────────────────

/** Creates an admin directly. Used by the CLI and by invitation acceptance. */
export async function createAdminUser(input: { email: string; name: string; password: string }, actorId?: string) {
  const email = emailSchema.parse(input.email);
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) throw new ServiceError("A user with this e-mail address already exists.", "CONFLICT");
  const passwordHash = await hashPassword(input.password);
  return db.$transaction(async (tx) => {
    const u = await tx.user.create({
      data: { email, name: cleanText(input.name), passwordHash, role: "ADMIN" },
    });
    await writeAudit(tx, {
      actorId: actorId ?? null,
      action: "admin.create",
      entityType: "User",
      entityId: u.id,
      metadata: { email },
    });
    return u;
  });
}

export async function createInvitation(admin: { id: string }, rawEmail: string, ip?: string) {
  const email = emailSchema.parse(rawEmail);
  const exists = await db.user.findUnique({ where: { email } });
  if (exists) throw new ServiceError("A user with this e-mail address already exists.", "CONFLICT");

  const token = generateToken();
  const inv = await db.$transaction(async (tx) => {
    // Only one live invitation per address.
    await tx.adminInvitation.updateMany({
      where: { email, acceptedAt: null, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    const created = await tx.adminInvitation.create({
      data: {
        email,
        tokenHash: hashToken(token),
        invitedById: admin.id,
        expiresAt: new Date(Date.now() + INVITE_TTL_MS),
      },
    });
    await writeAudit(tx, {
      actorId: admin.id,
      action: "admin.invite",
      entityType: "AdminInvitation",
      entityId: created.id,
      metadata: { email },
      ip,
    });
    return created;
  });

  const base = process.env.APP_URL ?? "http://localhost:3000";
  const link = `${base}/accept-invite/${token}`;
  sendEmails([
    {
      to: email,
      subject: "You have been invited to administer Gurupreet Agrotech",
      text: `You have been invited as an administrator. Create your account here (valid for 72 hours):\n\n${link}\n`,
    },
  ]);
  // The raw token exists only in this return value (and the e-mail); the
  // database stores just its hash.
  return { invitation: inv, link };
}

export async function getValidInvitation(token: string) {
  if (token.length < 20 || token.length > 200) return null;
  const inv = await db.adminInvitation.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!inv || inv.acceptedAt || inv.revokedAt || inv.expiresAt <= new Date()) return null;
  return inv;
}

export async function acceptInvitation(token: string, rawInput: unknown, ip?: string) {
  const input = acceptInviteSchema.parse(rawInput);
  const limit = await consume(`invite:ip:${ip ?? "unknown"}`, 10, 60 * 60);
  if (!limit.allowed) throw new ServiceError(waitMessage(limit), "LIMIT");

  const inv = await getValidInvitation(token);
  if (!inv) throw new ServiceError("This invitation is invalid or has expired. Ask an administrator for a new one.", "NOT_FOUND");

  const passwordHash = await hashPassword(input.password);
  return db.$transaction(async (tx) => {
    // Conditional update: a token can be redeemed exactly once.
    const claimed = await tx.adminInvitation.updateMany({
      where: { id: inv.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
      data: { acceptedAt: new Date() },
    });
    if (claimed.count !== 1) throw new ServiceError("This invitation has already been used.", "CONFLICT");
    const taken = await tx.user.findUnique({ where: { email: inv.email } });
    if (taken) throw new ServiceError("A user with this e-mail address already exists.", "CONFLICT");
    const u = await tx.user.create({
      data: { email: inv.email, name: cleanText(input.name), passwordHash, role: "ADMIN" },
    });
    await writeAudit(tx, {
      actorId: u.id,
      action: "admin.accept_invite",
      entityType: "AdminInvitation",
      entityId: inv.id,
      metadata: { email: inv.email },
      ip,
    });
    return u;
  });
}

export async function revokeInvitation(admin: { id: string }, invitationId: string) {
  const res = await db.adminInvitation.updateMany({
    where: { id: invitationId, acceptedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (res.count === 1) {
    await writeAudit(db, { actorId: admin.id, action: "admin.revoke_invite", entityType: "AdminInvitation", entityId: invitationId });
  }
}

export async function listAdminAccounts() {
  const [admins, invitations] = await Promise.all([
    db.user.findMany({
      where: { role: "ADMIN" },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, email: true, isActive: true, lastLoginAt: true, createdAt: true },
    }),
    db.adminInvitation.findMany({
      where: { acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      include: { invitedBy: { select: { name: true } } },
    }),
  ]);
  return { admins, invitations };
}

/**
 * Activates/deactivates any account. An admin cannot deactivate themselves,
 * and the last active admin can never be deactivated (no lock-out).
 */
export async function setUserActive(admin: { id: string }, userId: string, active: boolean, ip?: string) {
  if (userId === admin.id && !active) {
    throw new ServiceError("You cannot deactivate your own account.");
  }
  await db.$transaction(async (tx) => {
    const target = await tx.user.findUnique({ where: { id: userId } });
    if (!target) throw new ServiceError("User not found.", "NOT_FOUND");
    if (!active && target.role === "ADMIN") {
      const others = await tx.user.count({ where: { role: "ADMIN", isActive: true, id: { not: userId } } });
      if (others === 0) throw new ServiceError("At least one active administrator must remain.");
    }
    await tx.user.update({ where: { id: userId }, data: { isActive: active } });
    if (!active) await tx.session.deleteMany({ where: { userId } });
    await writeAudit(tx, {
      actorId: admin.id,
      action: active ? "user.activate" : "user.deactivate",
      entityType: "User",
      entityId: userId,
      metadata: { email: target.email, role: target.role },
      ip,
    });
  });
}
