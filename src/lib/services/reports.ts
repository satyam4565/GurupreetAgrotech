import { db } from "@/lib/db";
import type { RequestStatus } from "@/generated/prisma/enums";
import { istMonthKey, monthLabel, parseIstDate } from "@/lib/dates";
import { adminStatusCounts } from "@/lib/services/requests";

/**
 * Admin analytics. Everything is computed from the database on every call;
 * nothing is cached or hard-coded. Draft requests are excluded because they
 * have not been submitted.
 */

type Row = {
  submittedAt: Date | null;
  createdAt: Date;
  status: RequestStatus;
  productName: string;
  productSku: string;
  customerId: string;
  totalPaise: bigint;
};

async function loadRows(from?: string, to?: string): Promise<Row[]> {
  const f = from ? parseIstDate(from) : null;
  const t = to ? parseIstDate(to) : null;
  return db.saleAuthorizationRequest.findMany({
    where: {
      status: { not: "DRAFT" },
      ...(f || t
        ? {
            submittedAt: {
              ...(f ? { gte: f } : {}),
              ...(t ? { lt: new Date(t.getTime() + 86_400_000) } : {}),
            },
          }
        : {}),
    },
    select: {
      submittedAt: true,
      createdAt: true,
      status: true,
      productName: true,
      productSku: true,
      customerId: true,
      totalPaise: true,
    },
  });
}

/** The last `months` calendar months (IST) ending with the current one. */
function lastMonthKeys(months: number, now = new Date()): string[] {
  const keys: string[] = [];
  const [y, m] = istMonthKey(now).split("-").map(Number);
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

export async function getDashboardData() {
  const [counts, customers, rows] = await Promise.all([
    adminStatusCounts(),
    db.user.count({ where: { role: "CUSTOMER" } }),
    loadRows(),
  ]);

  const keys = lastMonthKeys(12);
  const monthly = new Map(keys.map((k) => [k, { requests: 0, approved: 0, rejected: 0 }]));
  const products = new Map<string, number>();
  const customerActivity = new Map<string, number>();

  for (const r of rows) {
    const key = istMonthKey(r.submittedAt ?? r.createdAt);
    const m = monthly.get(key);
    if (m) {
      m.requests++;
      if (r.status === "APPROVED") m.approved++;
      if (r.status === "REJECTED") m.rejected++;
    }
    products.set(r.productName, (products.get(r.productName) ?? 0) + 1);
    customerActivity.set(r.customerId, (customerActivity.get(r.customerId) ?? 0) + 1);
  }

  const topCustomerIds = [...customerActivity.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const users = await db.user.findMany({
    where: { id: { in: topCustomerIds.map(([id]) => id) } },
    select: { id: true, name: true, customerProfile: { select: { businessName: true } } },
  });
  const nameOf = new Map(users.map((u) => [u.id, u.customerProfile?.businessName || u.name]));

  return {
    counts,
    customers,
    monthly: keys.map((k) => ({ month: monthLabel(k), key: k, ...monthly.get(k)! })),
    byProduct: [...products.entries()]
      .map(([name, requests]) => ({ name, requests }))
      .sort((a, b) => b.requests - a.requests)
      .slice(0, 8),
    byCustomer: topCustomerIds.map(([id, requests]) => ({ name: nameOf.get(id) ?? "Customer", requests })),
    decided: { approved: counts.APPROVED, rejected: counts.REJECTED },
  };
}

export type ReportData = Awaited<ReturnType<typeof getReportData>>;

export async function getReportData(from?: string, to?: string) {
  const rows = await loadRows(from, to);
  const total = rows.length;
  const by = (s: RequestStatus) => rows.filter((r) => r.status === s).length;
  const approved = by("APPROVED");
  const rejected = by("REJECTED");
  const decided = approved + rejected;

  const keys = lastMonthKeys(12);
  const monthly = keys.map((k) => {
    const inMonth = rows.filter((r) => istMonthKey(r.submittedAt ?? r.createdAt) === k);
    return {
      key: k,
      month: monthLabel(k),
      requests: inMonth.length,
      approved: inMonth.filter((r) => r.status === "APPROVED").length,
      rejected: inMonth.filter((r) => r.status === "REJECTED").length,
    };
  });

  const productMap = new Map<string, { name: string; sku: string; requests: number; approved: number; rejected: number; approvedValuePaise: bigint }>();
  const custMap = new Map<string, { requests: number; approved: number; rejected: number; pending: number }>();
  for (const r of rows) {
    const p = productMap.get(r.productSku) ?? { name: r.productName, sku: r.productSku, requests: 0, approved: 0, rejected: 0, approvedValuePaise: 0n };
    p.requests++;
    if (r.status === "APPROVED") {
      p.approved++;
      p.approvedValuePaise += r.totalPaise;
    }
    if (r.status === "REJECTED") p.rejected++;
    productMap.set(r.productSku, p);

    const c = custMap.get(r.customerId) ?? { requests: 0, approved: 0, rejected: 0, pending: 0 };
    c.requests++;
    if (r.status === "APPROVED") c.approved++;
    else if (r.status === "REJECTED") c.rejected++;
    else c.pending++;
    custMap.set(r.customerId, c);
  }

  const users = await db.user.findMany({
    where: { id: { in: [...custMap.keys()] } },
    select: { id: true, name: true, email: true, customerProfile: { select: { businessName: true } } },
  });
  const customers = users
    .map((u) => ({
      name: u.name,
      business: u.customerProfile?.businessName ?? "",
      email: u.email,
      ...custMap.get(u.id)!,
    }))
    .sort((a, b) => b.requests - a.requests);

  return {
    from: from ?? "",
    to: to ?? "",
    total,
    pending: by("PENDING_REVIEW"),
    infoRequired: by("ADDITIONAL_INFORMATION_REQUIRED"),
    approved,
    rejected,
    // Share of DECIDED requests that were approved; null when none decided.
    approvalRatePct: decided ? Math.round((approved / decided) * 1000) / 10 : null,
    monthly,
    products: [...productMap.values()].sort((a, b) => b.requests - a.requests),
    customers,
  };
}

/** Escapes a value for CSV and neutralises spreadsheet formula injection. */
export function csvCell(value: string | number | bigint | null | undefined): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: (string | number | bigint | null | undefined)[][]): string {
  return "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
