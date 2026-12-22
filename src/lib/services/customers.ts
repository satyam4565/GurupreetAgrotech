import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { like, paged } from "@/lib/services/query";

export async function listCustomers(opts: {
  q?: string;
  state?: "active" | "inactive";
  page: number;
  pageSize: number;
}) {
  const where: Prisma.UserWhereInput = {
    role: "CUSTOMER",
    ...(opts.state ? { isActive: opts.state === "active" } : {}),
    ...(opts.q
      ? {
          OR: [
            { name: like(opts.q) },
            { email: like(opts.q) },
            { customerProfile: { businessName: like(opts.q) } },
            { customerProfile: { city: like(opts.q) } },
            { customerProfile: { gstin: like(opts.q) } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    db.user.findMany({
      where,
      include: { customerProfile: true, _count: { select: { requests: { where: { status: { not: "DRAFT" } } } } } },
      orderBy: { createdAt: "desc" },
      skip: (opts.page - 1) * opts.pageSize,
      take: opts.pageSize,
    }),
    db.user.count({ where }),
  ]);
  return paged(items, total, opts.page, opts.pageSize);
}

export async function getCustomerDetail(id: string) {
  const [user, requests] = await Promise.all([
    db.user.findFirst({
      where: { id, role: "CUSTOMER" },
      include: { customerProfile: true },
    }),
    db.saleAuthorizationRequest.findMany({
      where: { customerId: id, status: { not: "DRAFT" } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);
  if (!user) return null;
  return { user, requests };
}
