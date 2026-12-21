import type { Metadata } from "next";
import { PageBanner } from "@/components/site/parts";
import { CareersList } from "@/components/site/careers-list";
import { listOpenJobs } from "@/lib/services/careers";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Careers" };
export const dynamic = "force-dynamic";

export default async function CareersPage() {
  const jobs = await listOpenJobs();
  const items = jobs.map((j) => ({
    id: j.id,
    slug: j.slug,
    title: j.title,
    department: j.department,
    location: j.location,
    employmentType: j.employmentType,
    closesLabel: j.closesAt ? formatDate(j.closesAt) : null,
  }));

  return (
    <>
      <PageBanner eyebrow="Careers" title="Work with us">Current openings at the company. Apply online with your resume.</PageBanner>
      <section className="container-page py-10 md:py-14">
        <CareersList jobs={items} />
      </section>
    </>
  );
}
