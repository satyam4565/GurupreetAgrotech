import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import { ApplyForm } from "@/components/forms/apply-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { getOpenJobBySlug } from "@/lib/services/careers";
import { employmentTypeLabel } from "@/lib/status";
import { maxUploadBytes } from "@/lib/storage/files";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const j = await getOpenJobBySlug((await params).slug);
  return { title: j ? j.title : "Position not found" };
}

export default async function JobPage({ params }: { params: Promise<{ slug: string }> }) {
  const job = await getOpenJobBySlug((await params).slug);
  if (!job) notFound();
  return (
    <section className="container-page py-8 md:py-12">
      <Link href="/careers" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-forest-700 hover:underline"><ArrowLeft className="size-4" aria-hidden />All openings</Link>
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <h1 className="font-display text-3xl text-forest-900 md:text-4xl">{job.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
            <Badge tone="info" dot={false}>{employmentTypeLabel[job.employmentType]}</Badge>
            <span className="inline-flex items-center gap-1"><MapPin className="size-4" aria-hidden />{job.location}</span>
            {job.department && <span>{job.department}</span>}
          </div>
          <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-forest-700">About the role</h2>
          <p className="mt-2 whitespace-pre-line leading-relaxed text-ink-soft">{job.description}</p>
          {job.requirements && (<>
            <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-forest-700">Requirements</h2>
            <p className="mt-2 whitespace-pre-line leading-relaxed text-ink-soft">{job.requirements}</p>
          </>)}
        </div>
        <Card className="h-fit lg:sticky lg:top-24"><CardBody>
          <h2 className="text-lg font-semibold">Apply for this role</h2>
          <p className="mb-4 mt-1 text-sm text-ink-muted">Fill in your details and attach your resume.</p>
          <ApplyForm jobId={job.id} jobTitle={job.title} maxMb={Math.round(maxUploadBytes() / 1024 / 1024)} />
        </CardBody></Card>
      </div>
    </section>
  );
}
