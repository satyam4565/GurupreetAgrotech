import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { listAdminRequests } from "@/lib/services/requests";
import { toCsv } from "@/lib/services/reports";
import { formatDateTime, toIstDateString } from "@/lib/dates";
import { paiseToRupeeString } from "@/lib/money";
import { notFound } from "@/lib/http";
import type { RequestStatus } from "@/generated/prisma/enums";

export const runtime = "nodejs";

const STATUSES = ["PENDING_REVIEW", "ADDITIONAL_INFORMATION_REQUIRED", "APPROVED", "REJECTED"] as const;

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") return notFound();
  const sp = new URL(req.url).searchParams;
  const status = z.enum(STATUSES).safeParse(sp.get("status") ?? undefined);

  const rows: (string | number | bigint | null)[][] = [
    ["Reference", "Status", "Customer", "Business", "E-mail", "Product", "Product code", "Quantity", "Unit", "Unit price (INR)", "Tax %", "Total (INR)", "Buyer", "Sale location", "Submitted (IST)", "Decided (IST)", "Authorization number", "Valid until"],
  ];
  // Export everything that matches the filters, page by page.
  for (let page = 1; ; page++) {
    const res = await listAdminRequests({
      q: sp.get("q") ?? undefined,
      customer: sp.get("customer") ?? undefined,
      product: sp.get("product") ?? undefined,
      status: (status.success ? status.data : undefined) as RequestStatus | undefined,
      from: sp.get("from") ?? undefined,
      to: sp.get("to") ?? undefined,
      page,
      pageSize: 200,
    });
    for (const r of res.items) {
      rows.push([
        r.reference, r.status, r.customer.name, r.customer.customerProfile?.businessName ?? "", r.customer.email,
        r.productName, r.productSku, r.quantity, r.unit, paiseToRupeeString(r.unitPricePaise), r.taxRateBp / 100,
        paiseToRupeeString(r.totalPaise), r.buyerName, r.saleLocation,
        r.submittedAt ? formatDateTime(r.submittedAt) : "", r.decidedAt ? formatDateTime(r.decidedAt) : "",
        r.authorizationNumber ?? "", r.authorizationValidUntil ? toIstDateString(r.authorizationValidUntil) : "",
      ]);
    }
    if (page >= res.pageCount) break;
  }
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="authorization-requests-${toIstDateString(new Date())}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
