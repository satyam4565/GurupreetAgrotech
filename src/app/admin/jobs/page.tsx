import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { listAdminJobs } from "@/lib/services/careers";
import { employmentTypeLabel } from "@/lib/status";
import { formatDate } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/states";

export const metadata: Metadata = { title: "Job Postings" };
export const dynamic = "force-dynamic";

export default async function AdminJobsPage() {
  await requireAdmin();
  const jobs = await listAdminJobs();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Postings"
        description="Manage open and closed roles shown on the Careers page."
        actions={
          <Button asChild className="rounded-full px-5">
            <Link href="/admin/jobs/new"><Plus /> Post a Job</Link>
          </Button>
        }
      />

      <Card className="overflow-hidden">
        {jobs.length === 0 ? (
          <EmptyState
            icon={<Briefcase />}
            title="No job postings yet"
            action={<Button asChild className="rounded-full"><Link href="/admin/jobs/new"><Plus /> Post a Job</Link></Button>}
          >
            Create a job posting to accept online applications with resumes.
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-cream/70 text-xs uppercase tracking-wide text-ink-muted">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Role</th>
                  <th className="px-5 py-3.5 font-semibold">Type & Location</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Applications</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {jobs.map((j) => (
                  <tr key={j.id} className="transition-colors hover:bg-forest-50/40">
                    <td className="px-5 py-4">
                      <Link href={`/admin/jobs/${j.id}`} className="font-semibold text-forest-800 hover:underline">{j.title}</Link>
                      {j.department && <p className="text-xs text-ink-muted">{j.department}</p>}
                    </td>
                    <td className="px-5 py-4 text-ink-soft">
                      <p>{employmentTypeLabel[j.employmentType]} · {j.location}</p>
                      {j.closesAt && <p className="text-xs text-ink-muted">Closes {formatDate(j.closesAt)}</p>}
                    </td>
                    <td className="px-5 py-4">
                      <Badge tone={j.status === "OPEN" ? "success" : "neutral"}>{j.status}</Badge>
                    </td>
                    <td className="px-5 py-4 text-right font-semibold tabular">{j._count.applications}</td>
                    <td className="px-5 py-4 text-right">
                      <Button asChild size="sm" variant="outline" className="rounded-full">
                        <Link href={`/admin/jobs/${j.id}`}>Edit</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
