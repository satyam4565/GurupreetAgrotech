import { db, type Db, type Tx } from "@/lib/db";
import type { NotificationType } from "@/generated/prisma/enums";
import type { OutgoingEmail } from "@/lib/email";

type Client = Db | Tx;

export type NotificationInput = {
  type: NotificationType;
  title: string;
  body: string;
  href?: string;
};

/**
 * Creates an in-app notification and returns the matching e-mail (if the user
 * has an address). The caller sends returned e-mails after the transaction
 * commits, via sendEmails().
 */
export async function notifyUser(
  client: Client,
  userId: string,
  input: NotificationInput,
): Promise<OutgoingEmail | null> {
  const user = await client.user.findUnique({
    where: { id: userId },
    select: { email: true, isActive: true },
  });
  if (!user) return null;
  await client.notification.create({
    data: { userId, type: input.type, title: input.title, body: input.body, href: input.href ?? null },
  });
  if (!user.isActive) return null;
  const base = process.env.APP_URL ?? "http://localhost:3000";
  return {
    to: user.email,
    subject: input.title,
    text: `${input.body}${input.href ? `\n\nOpen: ${base}${input.href}` : ""}\n\n— Gurupreet Agrotech`,
  };
}

export async function notifyAdmins(
  client: Client,
  input: NotificationInput,
  exceptUserId?: string,
): Promise<OutgoingEmail[]> {
  const admins = await client.user.findMany({
    where: { role: "ADMIN", isActive: true, ...(exceptUserId ? { id: { not: exceptUserId } } : {}) },
    select: { id: true },
  });
  const mails: OutgoingEmail[] = [];
  for (const a of admins) {
    const m = await notifyUser(client, a.id, input);
    if (m) mails.push(m);
  }
  return mails;
}

export async function unreadCount(userId: string): Promise<number> {
  return db.notification.count({ where: { userId, readAt: null } });
}

export async function listNotifications(
  userId: string,
  opts: { page: number; pageSize: number; unreadOnly?: boolean },
) {
  const where = { userId, ...(opts.unreadOnly ? { readAt: null } : {}) };
  const [items, total] = await Promise.all([
    db.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (opts.page - 1) * opts.pageSize,
      take: opts.pageSize,
    }),
    db.notification.count({ where }),
  ]);
  return { items, total };
}

export async function recentNotifications(userId: string, take = 6) {
  return db.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take });
}

export async function markRead(userId: string, id: string) {
  await db.notification.updateMany({ where: { id, userId, readAt: null }, data: { readAt: new Date() } });
}

export async function markAllRead(userId: string) {
  await db.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}
