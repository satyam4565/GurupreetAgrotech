import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, FileCheck, HelpCircle, Users, XCircle } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { getDashboardData } from "@/lib/services/reports";
import { listAdminRequests } from "@/lib/services/requests";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { formatInr } from "@/lib/money";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Admin Dashboard" };
export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireAdmin();
  const [data, pending] = await Promise.all([
    getDashboardData(),
    listAdminRequests({ status: "PENDING_REVIEW", page: 1, pageSize: 8 }),
  ]);

  const stats = [
    { label: "Pending review", value: data.counts.PENDING_REVIEW, icon: Clock, tone: "bg-info-bg text-info-fg", href: "/admin/requests?status=PENDING_REVIEW" },
    { label: "Info required", value: data.counts.ADDITIONAL_INFORMATION_REQUIRED, icon: HelpCircle, tone: "bg-warn-bg text-warn-fg", href: "/admin/requests?status=ADDITIONAL_INFORMATION_REQUIRED" },
    { label: "Approved", value: data.counts.APPROVED, icon: CheckCircle2, tone: "bg-ok-bg text-ok-fg", href: "/admin/requests?status=APPROVED" },
    { label: "Rejected", value: data.counts.REJECTED, icon: XCircle, tone: "bg-bad-bg text-bad-fg", href: "/admin/requests?status=REJECTED" },
    { label: "Customers", value: data.customers, icon: Users, tone: "bg-forest-50 text-forest-800", href: "/admin/customers" },
  ];

  const maxMonthly = Math.max(1, ...data.monthly.map((m) => m.requests));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        description="Overview of sale authorization requests, approvals, and registered dealers."
        actions={
          <Button asChild className="rounded-full px-5">
            <Link href="/admin/requests?status=PENDING_REVIEW">Review Queue ({data.counts.PENDING_REVIEW})</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="flex items-center justify-between rounded-2xl border border-line bg-paper p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-forest-200 hover:shadow-lift"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{s.label}</p>
              <p className="mt-1.5 font-display text-3xl text-forest-900 tabular">{s.value}</p>
            </div>
            <span className={`flex size-10 items-center justify-center rounded-xl ${s.tone}`}>
              <s.icon className="size-5" aria-hidden />
            </span>
          </Link>
        ))}
      </div>

      {/* Pending queue */}
      <Card className="overflow-hidden">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Pending review queue</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/requests">All requests <ArrowRight /></Link>
          </Button>
        </CardHeader>
        {pending.items.length === 0 ? (
          <EmptyState icon={<FileCheck />} title="All caught up" className="py-12">
            There are no sale authorization requests waiting for review right now.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {pending.items.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/admin/requests/${r.id}`}
                  className="flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-forest-50/40 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-forest-800">{r.reference}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 font-medium text-ink">
                      {r.productName} · {r.quantity} {r.unit}
                    </p>
                    <p className="text-xs text-ink-muted">
                      Dealer: {r.customer.customerProfile?.businessName || r.customer.name} · Buyer: {r.buyerName} · {formatDate(r.submittedAt ?? r.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <span className="font-semibold text-forest-900 tabular">{formatInr(r.totalPaise)}</span>
                    <span className="text-xs font-medium text-forest-700">Review →</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Monthly activity & top products */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader><CardTitle>Last 12 months activity</CardTitle></CardHeader>
          <CardBody>
            <div className="grid h-44 grid-cols-12 items-end gap-2 pt-4">
              {data.monthly.map((m) => (
                <div key={m.key} className="flex h-full flex-col items-center justify-end gap-1.5">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="w-full rounded-t-md bg-forest-800 transition-all"
                      style={{ height: `${Math.max(m.requests > 0 ? 10 : 3, Math.round((m.requests / maxMonthly) * 100))}%` }}
                      title={`${m.month}: ${m.requests} requests (${m.approved} approved)`}
                    />
                  </div>
                  <span className="text-[10px] text-ink-muted">{m.month.split(" ")[0]}</span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Top products</CardTitle>
            <Button asChild variant="ghost" size="sm"><Link href="/admin/reports">Full report</Link></Button>
          </CardHeader>
          <CardBody>
            {data.byProduct.length === 0 ? (
              <p className="text-sm text-ink-muted">No submitted requests yet.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {data.byProduct.map((p) => (
                  <li key={p.name} className="flex items-center justify-between gap-4">
                    <span className="truncate text-ink">{p.name}</span>
                    <span className="shrink-0 rounded-full bg-forest-50 px-2.5 py-0.5 text-xs font-semibold text-forest-800 tabular">
                      {p.requests}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
