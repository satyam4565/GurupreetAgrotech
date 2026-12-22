import type { Metadata } from "next";
import { Compass, Eye, Handshake, Scale, ShieldCheck, Sprout, Target } from "lucide-react";
import { PageBanner, SectionHeading, DraftNotice } from "@/components/site/parts";
import { companyConfig } from "@/lib/config/company";
import { getCompanyProfile } from "@/lib/services/settings";

export const metadata: Metadata = { title: "About Us" };
export const revalidate = 60;

const valueIcons = [Scale, Eye, ShieldCheck, Handshake];

export default async function AboutPage() {
  const company = await getCompanyProfile();
  const a = companyConfig.about;
  return (
    <>
      <PageBanner eyebrow="About Us" title={company.name}>{a.intro}</PageBanner>

      <section className="container-page py-12 md:py-16">
        <DraftNotice>
          The text on this page is starter content written to describe how this platform works. It is not an official company history or statement, and it contains no certifications, awards, capacities or specifications. The company should review and replace it.
        </DraftNotice>

        {/* Business overview + 4-step Approach timeline */}
        <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="lg:col-span-6 lg:pt-2">
            <SectionHeading eyebrow="Business overview" title="One place for products, dealers and approvals">
              {a.overview}
            </SectionHeading>
          </div>

          <div className="rounded-2xl border border-line bg-paper p-6 shadow-card sm:p-8 lg:col-span-6">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
              <span className="flex size-7 items-center justify-center rounded-lg bg-forest-50 text-forest-700 ring-1 ring-forest-100">
                <Compass className="size-4" aria-hidden />
              </span>
              Our approach
            </h3>
            <ol className="relative mt-6 space-y-6">
              {a.approach.map((s, i) => (
                <li key={s} className="relative flex items-start gap-4">
                  {i < a.approach.length - 1 && (
                    <span
                      className="absolute bottom-[-1.75rem] left-[15px] top-8 w-px border-l-2 border-dashed border-forest-200"
                      aria-hidden
                    />
                  )}
                  <span className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-forest-800 text-xs font-semibold text-white shadow-card ring-4 ring-paper tabular">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p className="pt-1 text-[15px] leading-relaxed text-ink-soft">{s}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Mission & Vision */}
        <div className="mt-16 grid gap-6 md:grid-cols-2">
          <div className="relative overflow-hidden rounded-2xl border border-line bg-paper p-7 shadow-card transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lift sm:p-9">
            <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-forest-800 via-forest-600 to-leaf-400" aria-hidden />
            <span className="flex size-12 items-center justify-center rounded-2xl bg-forest-50 text-forest-700 ring-1 ring-forest-100">
              <Target className="size-6" aria-hidden />
            </span>
            <h3 className="mt-5 font-display text-2xl text-forest-900 sm:text-[1.75rem]">Mission</h3>
            <p className="measure mt-3 text-[15px] leading-relaxed text-ink-soft sm:text-base">{a.mission}</p>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-line bg-paper p-7 shadow-card transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lift sm:p-9">
            <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-leaf-400 via-forest-600 to-forest-800" aria-hidden />
            <span className="flex size-12 items-center justify-center rounded-2xl bg-forest-50 text-forest-700 ring-1 ring-forest-100">
              <Sprout className="size-6" aria-hidden />
            </span>
            <h3 className="mt-5 font-display text-2xl text-forest-900 sm:text-[1.75rem]">Vision</h3>
            <p className="measure mt-3 text-[15px] leading-relaxed text-ink-soft sm:text-base">{a.vision}</p>
          </div>
        </div>

        {/* Values */}
        <div className="mt-20">
          <SectionHeading eyebrow="Values" title="What we hold ourselves to" />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {a.values.map((v, i) => {
              const Icon = valueIcons[i % valueIcons.length];
              return (
                <div
                  key={v.title}
                  className="group rounded-2xl border border-line bg-paper p-6 shadow-card transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-forest-200 hover:shadow-lift"
                >
                  <span className="flex size-11 items-center justify-center rounded-xl bg-forest-50 text-forest-700 ring-1 ring-forest-100 transition-colors duration-200 group-hover:bg-forest-800 group-hover:text-leaf-400 group-hover:ring-forest-800">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-semibold text-ink">{v.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{v.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
