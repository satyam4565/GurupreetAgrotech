import type { Metadata } from "next";
import Link from "next/link";
import { Download, FilePlus2, FileText, Search } from "lucide-react";
import { requireCustomer } from "@/lib/auth/guards";
import { customerStatusCounts, listCustomerRequests, type RequestSort } from "@/lib/services/requests";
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

export const metadata: Metadata = { title: "My Requests" };
export const dynamic = "force-dynamic";

const STATUSES: RequestStatus[] = [
  "DRAFT",
  "PENDING_REVIEW",
  "ADDITIONAL_INFORMATION_REQUIRED",
  "APPROVED",
  "REJECTED",
];

export default async function PortalRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; sort?: string; page?: string }>;
}) {
  const user = await requireCustomer();
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 80) || undefined;
  const status = STATUSES.includes(sp.status as RequestStatus) ? (sp.status as RequestStatus) : undefined;
  const sort = (["newest", "oldest", "value_desc", "value_asc"].includes(sp.sort ?? "")
    ? sp.sort
    : "newest") as RequestSort;
  const page = clampPage(sp.page);

  const [counts, res] = await Promise.all([
    customerStatusCounts(user.id),
    listCustomerRequests(user.id, { q, status, sort, page, pageSize: 12 }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Authorization Requests"
        description="Track every proposed sale from draft through company approval."
        actions={
          <Button asChild className="rounded-full px-5">
            <Link href="/portal/requests/new"><FilePlus2 /> New Request</Link>
          </Button>
        }
      />

      {/* Status filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/portal/requests"
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
            !status ? "bg-forest-800 text-white" : "border border-line bg-paper text-ink-soft hover:bg-forest-50"
          }`}
        >
          All ({counts.total})
        </Link>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/portal/requests?status=${s}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              status === s ? "bg-forest-800 text-white" : "border border-line bg-paper text-ink-soft hover:bg-forest-50"
            }`}
          >
            {requestStatusMeta[s].label} ({counts[s]})
          </Link>
        ))}
      </div>

      {/* Search & sort */}
      <form className="flex flex-col gap-3 sm:flex-row">
        {status && <input type="hidden" name="status" value={status} />}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <Input name="q" defaultValue={q} placeholder="Search by reference, product, buyer or auth number..." className="pl-10" />
        </div>
        <Select name="sort" defaultValue={sort} className="sm:w-48" aria-label="Sort requests">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="value_desc">Highest value</option>
          <option value="value_asc">Lowest value</option>
        </Select>
        <Button type="submit">Filter</Button>
        {(q || status) && (
          <Button asChild variant="outline"><Link href="/portal/requests">Clear</Link></Button>
        )}
      </form>

      {/* Results */}
      <Card className="overflow-hidden">
        {res.items.length === 0 ? (
          <EmptyState
            icon={<FileText />}
            title="No authorization requests found"
            action={
              q || status ? (
                <Button asChild variant="outline" className="rounded-full"><Link href="/portal/requests">Clear filters</Link></Button>
              ) : (
                <Button asChild className="rounded-full"><Link href="/portal/requests/new"><FilePlus2 /> New Request</Link></Button>
              )
            }
          >
            {q || status ? "Try a different search or status filter." : "Submit your first proposed sale to get started."}
          </EmptyState>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-cream/70 text-xs uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Reference</th>
                    <th className="px-5 py-3.5 font-semibold">Product</th>
                    <th className="px-5 py-3.5 font-semibold">Buyer</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Total</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {res.items.map((r) => (
                    <tr key={r.id} className="transition-colors hover:bg-forest-50/40">
                      <td className="px-5 py-4 align-top">
                        <Link href={`/portal/requests/${r.id}`} className="font-mono text-xs font-semibold text-forest-800 hover:underline">
                          {r.reference}
                        </Link>
                        <p className="mt-0.5 text-xs text-ink-muted">{formatDate(r.createdAt)}</p>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <p className="font-medium text-ink">{r.productName}</p>
                        <p className="text-xs text-ink-muted">{r.quantity} {r.unit}{r.variantName ? ` · ${r.variantName}` : ""}</p>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <p className="text-ink">{r.buyerName || "—"}</p>
                        <p className="text-xs text-ink-muted">{r.saleLocation || "—"}</p>
                      </td>
                      <td className="px-5 py-4 align-top text-right font-semibold text-forest-900 tabular">
                        {formatInr(r.totalPaise)}
                      </td>
                      <td className="px-5 py-4 align-top">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="px-5 py-4 align-top text-right">
                        <div className="inline-flex items-center gap-2">
                          {r.status === "APPROVED" && (
                            <Button asChild size="sm" variant="secondary" className="rounded-full">
                              <a href={`/api/requests/${r.id}/certificate`} target="_blank" rel="noreferrer">
                                <Download className="size-3.5" /> PDF
                              </a>
                            </Button>
                          )}
                          <Button asChild size="sm" variant="outline" className="rounded-full">
                            <Link href={`/portal/requests/${r.id}`}>
                              {r.status === "DRAFT" || r.status === "ADDITIONAL_INFORMATION_REQUIRED" ? "Edit" : "View"}
                            </Link>
                          </Button>
                        </div>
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
              basePath="/portal/requests"
              params={{ q, status, sort }}
            />
          </>
        )}
      </Card>
    </div>
  );
}
