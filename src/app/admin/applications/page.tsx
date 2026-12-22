import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { listApplications } from "@/lib/services/careers";
import { clampPage } from "@/lib/services/query";
import { formatDate } from "@/lib/dates";
import { applicationStatusMeta } from "@/lib/status";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { ApplicationStatusControl } from "@/components/admin/inbox-controls";
import type { ApplicationStatus } from "@/generated/prisma/enums";

export const metadata: Metadata = { title: "Job Applications" };
export const dynamic = "force-dynamic";

const STATUSES: ApplicationStatus[] = ["NEW", "REVIEWING", "SHORTLISTED", "REJECTED"];

export default async function AdminApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as ApplicationStatus)
    ? (sp.status as ApplicationStatus)
    : undefined;
  const page = clampPage(sp.page);

  const res = await listApplications({ status, page, pageSize: 15 });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Applications"
        description="Review candidate submissions, update status, and download resumes."
      />

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/admin/applications"
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
            !status ? "bg-forest-800 text-white" : "border border-line bg-paper text-ink-soft hover:bg-forest-50"
          }`}
        >
          All
        </Link>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/applications?status=${s}`}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              status === s ? "bg-forest-800 text-white" : "border border-line bg-paper text-ink-soft hover:bg-forest-50"
            }`}
          >
            {applicationStatusMeta[s].label}
          </Link>
        ))}
      </div>

      <Card className="overflow-hidden">
        {res.items.length === 0 ? (
          <EmptyState icon={<Briefcase />} title="No job applications">
            Applications submitted through the Careers page will appear here.
          </EmptyState>
        ) : (
          <>
            <ul className="divide-y divide-line">
              {res.items.map((a) => (
                <li key={a.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{a.applicantName}</p>
                    <p className="text-xs text-ink-muted">
                      Applied for <strong className="text-ink">{a.job.title}</strong> · {a.email} · {a.phone} · {formatDate(a.createdAt)}
                    </p>
                    {a.coverNote && <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{a.coverNote}</p>}
                  </div>
                  <ApplicationStatusControl id={a.id} status={a.status} />
                </li>
              ))}
            </ul>
            <Pagination
              page={res.page}
              pageCount={res.pageCount}
              total={res.total}
              pageSize={res.pageSize}
              basePath="/admin/applications"
              params={{ status }}
            />
          </>
        )}
      </Card>
    </div>
  );
}
