import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight, Bell, CheckCircle2, Clock, FilePlus2, FileText, HelpCircle, XCircle,
} from "lucide-react";
import { requireCustomer } from "@/lib/auth/guards";
import { customerStatusCounts, listCustomerRequests } from "@/lib/services/requests";
import { recentNotifications } from "@/lib/services/notifications";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { formatInr } from "@/lib/money";
import { formatDate, timeAgo } from "@/lib/dates";

export const metadata: Metadata = { title: "Customer Dashboard" };
export const dynamic = "force-dynamic";

export default async function PortalDashboardPage() {
  const user = await requireCustomer();
  const [counts, recent, notes] = await Promise.all([
    customerStatusCounts(user.id),
    listCustomerRequests(user.id, { page: 1, pageSize: 6 }),
    recentNotifications(user.id, 5),
  ]);

  const stats = [
    { label: "Pending review", value: counts.PENDING_REVIEW, icon: Clock, tone: "text-info-fg bg-info-bg", href: "/portal/requests?status=PENDING_REVIEW" },
    { label: "Info required", value: counts.ADDITIONAL_INFORMATION_REQUIRED, icon: HelpCircle, tone: "text-warn-fg bg-warn-bg", href: "/portal/requests?status=ADDITIONAL_INFORMATION_REQUIRED" },
    { label: "Approved", value: counts.APPROVED, icon: CheckCircle2, tone: "text-ok-fg bg-ok-bg", href: "/portal/requests?status=APPROVED" },
    { label: "Rejected", value: counts.REJECTED, icon: XCircle, tone: "text-bad-fg bg-bad-bg", href: "/portal/requests?status=REJECTED" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user.name.split(" ")[0]}`}
        description="Submit proposed sales for company approval and download your authorization certificates."
        actions={
          <Button asChild className="rounded-full px-5">
            <Link href="/portal/requests/new"><FilePlus2 /> New Authorization Request</Link>
          </Button>
        }
      />

      {/* Status summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="group flex items-center justify-between rounded-2xl border border-line bg-paper p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-forest-200 hover:shadow-lift"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{s.label}</p>
              <p className="mt-1.5 font-display text-3xl text-forest-900 tabular">{s.value}</p>
            </div>
            <span className={`flex size-11 items-center justify-center rounded-xl ${s.tone}`}>
              <s.icon className="size-5" aria-hidden />
            </span>
          </Link>
        ))}
      </div>

      {counts.DRAFT > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-paper px-5 py-3.5 text-sm shadow-card">
          <p className="text-ink-soft">
            You have <strong className="text-ink">{counts.DRAFT}</strong> unsaved draft {counts.DRAFT === 1 ? "request" : "requests"} waiting to be submitted.
          </p>
          <Button asChild size="sm" variant="outline" className="rounded-full">
            <Link href="/portal/requests?status=DRAFT">View drafts <ArrowRight /></Link>
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent requests */}
        <Card className="overflow-hidden lg:col-span-8">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Recent authorization requests</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/portal/requests">View all <ArrowRight /></Link>
            </Button>
          </CardHeader>
          {recent.items.length === 0 ? (
            <EmptyState
              icon={<FileText />}
              title="No requests yet"
              action={
                <Button asChild className="rounded-full">
                  <Link href="/portal/requests/new"><FilePlus2 /> Create your first request</Link>
                </Button>
              }
            >
              Choose a catalogue product, attach your bill or quotation, and submit it for approval.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {recent.items.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/portal/requests/${r.id}`}
                    className="flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-forest-50/40 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-forest-800">{r.reference}</span>
                        <StatusBadge status={r.status} />
                      </div>
                      <p className="mt-1 truncate font-medium text-ink">
                        {r.productName}{r.variantName ? ` · ${r.variantName}` : ""}
                      </p>
                      <p className="text-xs text-ink-muted">
                        Buyer: {r.buyerName || "—"} · {r.quantity} {r.unit} · {formatDate(r.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <span className="font-semibold text-forest-900 tabular">{formatInr(r.totalPaise)}</span>
                      <span className="text-xs font-medium text-forest-700">Open →</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Recent notifications */}
        <Card className="overflow-hidden lg:col-span-4">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Notifications</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/portal/notifications">See all</Link>
            </Button>
          </CardHeader>
          {notes.length === 0 ? (
            <EmptyState icon={<Bell />} title="No notifications" className="py-10">
              Status updates will appear here.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {notes.map((n) => (
                <li key={n.id} className={`px-5 py-3.5 text-sm ${!n.readAt ? "bg-forest-50/45" : ""}`}>
                  <p className="font-medium text-ink">{n.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">{n.body}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">{timeAgo(n.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
