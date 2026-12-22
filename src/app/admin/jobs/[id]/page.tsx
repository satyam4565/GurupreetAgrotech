import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { getAdminJob } from "@/lib/services/careers";
import { toIstDateString } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/states";
import { JobForm } from "@/components/admin/job-form";

export const metadata: Metadata = { title: "Edit Job Posting" };
export const dynamic = "force-dynamic";

export default async function AdminEditJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const job = await getAdminJob(id);
  if (!job) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={`Edit ${job.title}`}
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link href="/admin/jobs"><ArrowLeft /> Back to jobs</Link>
          </Button>
        }
      />
      <JobForm
        initial={{
          id: job.id,
          title: job.title,
          department: job.department ?? "",
          location: job.location,
          employmentType: job.employmentType,
          description: job.description,
          requirements: job.requirements ?? "",
          closesAt: job.closesAt ? toIstDateString(job.closesAt) : "",
          status: job.status,
        }}
      />
    </div>
  );
}
