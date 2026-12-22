import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/states";
import { JobForm } from "@/components/admin/job-form";

export const metadata: Metadata = { title: "New Job Posting" };
export const dynamic = "force-dynamic";

export default async function AdminNewJobPage() {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="New Job Posting"
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link href="/admin/jobs"><ArrowLeft /> Back to jobs</Link>
          </Button>
        }
      />
      <JobForm />
    </div>
  );
}
