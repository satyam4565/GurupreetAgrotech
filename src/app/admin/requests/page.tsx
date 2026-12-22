import type { Metadata } from "next";
import Link from "next/link";
import { Download, FileText, Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { adminStatusCounts, listAdminRequests, type RequestSort } from "@/lib/services/requests";
import { clampPage } from "@/lib/services/query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/fields";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { formatInr } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import { requestStatusMeta } from "@/lib/status";
import type { RequestStatus } from "@/generated/prisma/enums";

export const metadata: Metadata = { title: "Authorization Requests" };
export const dynamic = "force-dynamic";

const STATUSES: RequestStatus[] = [
  "PENDING_REVIEW",
  "ADDITIONAL_INFORMATION_REQUIRED",
  "APPROVED",
  "REJECTED",
];

export default async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; sort?: string; page?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 80) || undefined;
  const status = STATUSES.includes(sp.status as RequestStatus) ? (sp.status as RequestStatus) : undefined;
  const sort = (["newest", "oldest", "value_desc", "value_asc"].includes(sp.sort ?? "")
    ? sp.sort
    : "newest") as RequestSort;
  const page = clampPage(sp.page);

  const [counts, res] = await Promise.all([
    adminStatusCounts(),
    listAdminRequests({ q, status, sort, page, pageSize: 15 }),
  ]);

  const exportParams = new URLSearchParams();
  if (q) exportParams.set("q", q);
  if (status) exportParams.set("status", status);
  const exportHref = `/api/admin/export/requests${exportParams.toString() ? `?${exportParams}` : ""}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Authorization Requests"
        description="Review submitted dealer sales, approve certificates, or request additional documents."
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <a href={exportHref}><Download /> Export CSV</a>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/admin/requests"
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
            !status ? "bg-forest-800 text-white" : "border border-line bg-paper text-ink-soft hover:bg-forest-50"
          }`}
        >
          All ({counts.total})
        </Link>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/requests?status=${s}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              status === s ? "bg-forest-800 text-white" : "border border-line bg-paper text-ink-soft hover:bg-forest-50"
            }`}
          >
            {requestStatusMeta[s].label} ({counts[s]})
          </Link>
        ))}
      </div>

      <form className="flex flex-col gap-3 sm:flex-row">
        {status && <input type="hidden" name="status" value={status} />}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <Input name="q" defaultValue={q} placeholder="Search reference, dealer, product, buyer or auth number..." className="pl-10" />
        </div>
        <Select name="sort" defaultValue={sort} className="sm:w-48" aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="value_desc">Highest value</option>
          <option value="value_asc">Lowest value</option>
        </Select>
        <Button type="submit">Filter</Button>
        {(q || status) && <Button asChild variant="outline"><Link href="/admin/requests">Clear</Link></Button>}
      </form>

      <Card className="overflow-hidden">
        {res.items.length === 0 ? (
          <EmptyState icon={<FileText />} title="No requests match your filters">
            Try clearing your search or choosing another status.
          </EmptyState>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-cream/70 text-xs uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Reference</th>
                    <th className="px-5 py-3.5 font-semibold">Dealer</th>
                    <th className="px-5 py-3.5 font-semibold">Product</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Total</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {res.items.map((r) => (
                    <tr key={r.id} className="transition-colors hover:bg-forest-50/40">
                      <td className="px-5 py-4 align-top">
                        <Link href={`/admin/requests/${r.id}`} className="font-mono text-xs font-semibold text-forest-800 hover:underline">
                          {r.reference}
                        </Link>
                        <p className="mt-0.5 text-xs text-ink-muted">{formatDate(r.submittedAt ?? r.createdAt)}</p>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <p className="font-medium text-ink">{r.customer.customerProfile?.businessName || r.customer.name}</p>
                        <p className="text-xs text-ink-muted">{r.customer.email}</p>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <p className="text-ink">{r.productName}</p>
                        <p className="text-xs text-ink-muted">{r.quantity} {r.unit} · Buyer: {r.buyerName}</p>
                      </td>
                      <td className="px-5 py-4 align-top text-right font-semibold text-forest-900 tabular">
                        {formatInr(r.totalPaise)}
                      </td>
                      <td className="px-5 py-4 align-top"><StatusBadge status={r.status} /></td>
                      <td className="px-5 py-4 align-top text-right">
                        <Button asChild size="sm" variant={r.status === "PENDING_REVIEW" ? "primary" : "outline"} className="rounded-full">
                          <Link href={`/admin/requests/${r.id}`}>
                            {r.status === "PENDING_REVIEW" ? "Review" : "View"}
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={res.page}
              pageCount={res.pageCount}
              total={res.total}
              pageSize={res.pageSize}
              basePath="/admin/requests"
              params={{ q, status, sort }}
            />
          </>
        )}
      </Card>
    </div>
  );
}
