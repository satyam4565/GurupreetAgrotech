import { getSessionUser } from "@/lib/auth/session";
import { getReportData, toCsv } from "@/lib/services/reports";
import { toIstDateString } from "@/lib/dates";
import { paiseToRupeeString } from "@/lib/money";
import { notFound } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") return notFound();
  const sp = new URL(req.url).searchParams;
  const data = await getReportData(sp.get("from") ?? undefined, sp.get("to") ?? undefined);

  const rows: (string | number | null)[][] = [
    ["SUMMARY"],
    ["Total requests", data.total], ["Pending review", data.pending], ["Information required", data.infoRequired],
    ["Approved", data.approved], ["Rejected", data.rejected],
    ["Approval rate % (of decided)", data.approvalRatePct ?? "n/a"],
    [],
    ["MONTHLY TREND"], ["Month", "Requests", "Approved", "Rejected"],
    ...data.monthly.map((m) => [m.key, m.requests, m.approved, m.rejected]),
    [],
    ["PRODUCT-WISE"], ["Product", "Code", "Requests", "Approved", "Rejected", "Approved value (INR)"],
    ...data.products.map((p) => [p.name, p.sku, p.requests, p.approved, p.rejected, paiseToRupeeString(p.approvedValuePaise)]),
    [],
    ["CUSTOMER-WISE"], ["Customer", "Business", "E-mail", "Requests", "Approved", "Rejected", "Open"],
    ...data.customers.map((c) => [c.name, c.business, c.email, c.requests, c.approved, c.rejected, c.pending]),
  ];
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="report-${toIstDateString(new Date())}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
