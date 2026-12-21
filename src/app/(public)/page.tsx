import Link from "next/link";
import {
  ArrowRight, BadgeCheck, ClipboardCheck, FileCheck2, FileUp, History, Lock, Mail, MapPin, Phone, QrCode, Store, UserPlus,
} from "lucide-react";
import { HomeHero } from "@/components/home/home-hero";
import { Eyebrow, ProductCard, SectionHeading } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { companyConfig } from "@/lib/config/company";
import { featuredProducts } from "@/lib/services/products";
import { getCompanyProfile } from "@/lib/services/settings";

export const dynamic = "force-dynamic";

const steps = [
  { icon: UserPlus, title: "Register", text: "Create a customer account with your business details." },
  { icon: FileUp, title: "Submit the sale", text: "Choose a catalogue product, enter the proposed sale and attach your bill or quotation." },
  { icon: ClipboardCheck, title: "Company review", text: "An administrator approves, rejects, or asks you for more information." },
  { icon: FileCheck2, title: "Get the certificate", text: "Approved sales receive a certificate with a unique number and QR code." },
];

const strengths = [
  { icon: History, title: "A complete record", text: "Every submission, decision and comment is timestamped and kept." },
  { icon: Lock, title: "Private by design", text: "Your documents are stored privately and visible only to you and the company." },
  { icon: BadgeCheck, title: "Nothing unapproved", text: "No certificate can exist for a request that has not been approved." },
  { icon: QrCode, title: "Publicly verifiable", text: "Anyone can confirm a certificate is valid, without seeing private details." },
];

const trust = [
  { icon: BadgeCheck, title: "100% verified sales", text: "Every authorized sale is reviewed first." },
  { icon: History, title: "Digital audit trail", text: "Each decision is timestamped and kept." },
  { icon: Store, title: "Direct dealer portal", text: "Submit and track requests online." },
  { icon: QrCode, title: "Public verification", text: "Certificates carry a number and QR code." },
];

export default async function HomePage() {
  const [company, products] = await Promise.all([getCompanyProfile(), featuredProducts(4)]);
  const ph = companyConfig.placeholders;
  return (
    <>
      <HomeHero />

      {/* ── About / value ── */}
      <section className="container-page py-20 md:py-28">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <Eyebrow>About the company</Eyebrow>
            <h2 className="font-display text-[2.1rem] leading-[1.1] text-forest-900 md:text-[2.75rem]">
              {company.name} and its authorized sales
            </h2>
            <p className="measure mt-6 text-lg leading-relaxed text-ink-soft">{companyConfig.about.intro}</p>
          </div>
          <div className="lg:col-span-5 lg:pt-12">
            <div className="relative rounded-2xl border border-line bg-paper p-7 shadow-card">
              <span className="absolute -top-px left-7 h-[3px] w-14 rounded-b-full bg-leaf-500" aria-hidden />
              <p className="leading-relaxed text-ink-soft">{companyConfig.about.overview}</p>
              <Button asChild variant="outline" className="mt-6 rounded-full">
                <Link href="/about">More about us <ArrowRight /></Link>
              </Button>
            </div>
          </div>
        </div>

        <ul className="mt-14 grid overflow-hidden rounded-2xl border border-line bg-paper shadow-card sm:grid-cols-2 lg:grid-cols-4">
          {trust.map((t, i) => (
            <li
              key={t.title}
              className={[
                "flex items-start gap-4 p-6",
                i > 0 ? "border-t border-line" : "",
                i === 1 ? "sm:border-t-0 sm:border-l" : "",
                i === 2 ? "sm:border-l-0 lg:border-t-0 lg:border-l" : "",
                i === 3 ? "sm:border-l lg:border-t-0" : "",
              ].join(" ")}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-forest-800 text-leaf-400"><t.icon className="size-5" aria-hidden /></span>
              <div>
                <p className="font-semibold text-forest-900">{t.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">{t.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Product catalogue preview ── */}
      <section className="border-y border-line bg-paper py-20 md:py-24">
        <div className="container-page">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading eyebrow="Products" title="From the company catalogue">Only products in the official catalogue can be submitted for authorization.</SectionHeading>
            <Button asChild variant="outline" className="shrink-0 self-start rounded-full sm:self-auto">
              <Link href="/products">View all products <ArrowRight /></Link>
            </Button>
          </div>
          {products.length === 0 ? (
            <p className="mt-10 rounded-2xl border border-dashed border-line-strong bg-cream p-10 text-center text-ink-muted">Products will appear here once the company publishes its catalogue.</p>
          ) : (
            <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((p) => <li key={p.id} className="h-full"><ProductCard p={p} /></li>)}
            </ul>
          )}
        </div>
      </section>

      {/* ── Authorized-dealer process ── */}
      <section className="container-page py-20 md:py-28">
        <SectionHeading eyebrow="How it works" title="The authorized-dealer process" align="center">
          Four steps from proposed sale to a verifiable authorization.
        </SectionHeading>
        <ol className="relative mt-14 grid gap-0 lg:grid-cols-4 lg:gap-6">
          {/* desktop connector through the badge centres */}
          <span className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-7 hidden border-t-2 border-dashed border-forest-200 lg:block" aria-hidden />
          {steps.map((s, i) => (
            <li key={s.title} className="group relative flex gap-5 pb-10 last:pb-0 lg:flex-col lg:items-center lg:gap-0 lg:pb-0 lg:text-center">
              {/* mobile/tablet vertical connector */}
              {i < steps.length - 1 && <span className="absolute bottom-0 left-7 top-14 border-l-2 border-dashed border-forest-200 lg:hidden" aria-hidden />}
              <span className="relative z-10 flex size-14 shrink-0 items-center justify-center rounded-full bg-paper font-display text-lg text-forest-800 shadow-card ring-1 ring-line transition-all duration-200 ease-out group-hover:bg-forest-800 group-hover:text-white group-hover:ring-forest-800 tabular">
                {String(i + 1).padStart(2, "0")}
                <span className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-leaf-400 text-forest-950 ring-2 ring-cream">
                  <s.icon className="size-3" aria-hidden />
                </span>
              </span>
              <div className="min-w-0 flex-1 rounded-2xl border border-line bg-paper p-5 shadow-card transition-all duration-200 ease-out group-hover:-translate-y-0.5 group-hover:shadow-lift lg:mt-6 lg:w-full lg:flex-none">
                <h3 className="font-semibold text-ink">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Strengths of the system ── */}
      <section className="border-y border-line bg-paper py-20 md:py-24">
        <div className="container-page">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-4">
              <SectionHeading eyebrow="Why it matters" title="Strengths of the system">
                Built so that every authorized sale is accountable, private and easy to check.
              </SectionHeading>
            </div>
            <div className="grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:col-span-8">
              {strengths.map((s) => (
                <div key={s.title} className="group flex gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-forest-50 text-forest-700 ring-1 ring-forest-100 transition-all duration-200 ease-out group-hover:bg-forest-800 group-hover:text-leaf-400 group-hover:ring-forest-800">
                    <s.icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-semibold text-ink">{s.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{s.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-16 rounded-3xl bg-forest-50/70 p-2 ring-1 ring-forest-100">
            <p className="px-5 pb-2 pt-3 text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">Our core values</p>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {companyConfig.about.values.map((v, i) => (
                <li key={v.title} className="rounded-2xl bg-paper p-5 transition-shadow duration-200 ease-out hover:shadow-lift">
                  <span className="font-display text-sm text-leaf-600 tabular">{String(i + 1).padStart(2, "0")}</span>
                  <p className="mt-2 font-semibold text-forest-900">{v.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">{v.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── CTA band ── */}
      <section className="container-page pt-20 md:pt-24">
        <div className="relative isolate overflow-hidden rounded-3xl bg-forest-900 px-6 py-14 text-white md:px-14 md:py-16">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(55%_120%_at_100%_0%,rgb(163_201_98/0.25),transparent_60%),radial-gradient(45%_100%_at_0%_100%,rgb(61_122_84/0.6),transparent_70%)]" aria-hidden />
          <div className="grain pointer-events-none absolute inset-0 -z-10 opacity-[0.07]" aria-hidden />
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="font-display text-[2rem] leading-[1.1] md:text-[2.6rem]">Ready to submit your first sale?</h2>
              <p className="mt-3 text-forest-100/90">Create your customer account in a few minutes, or sign in to continue where you left off.</p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" variant="accent" className="rounded-full px-7"><Link href="/register">Create an account <ArrowRight /></Link></Button>
              <Button asChild size="lg" variant="outline" className="rounded-full border-white/30 bg-transparent px-7 text-white hover:border-white/50 hover:bg-white/10 hover:text-white"><Link href="/login">Sign in</Link></Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Contact band ── */}
      <section className="container-page py-20 md:py-24">
        <div className="grid overflow-hidden rounded-3xl border border-line bg-paper shadow-card lg:grid-cols-[1fr_1.25fr]">
          <div className="flex flex-col justify-center gap-6 p-8 md:p-10">
            <SectionHeading eyebrow="Contact" title="Talk to the company">Questions before you register? Reach out.</SectionHeading>
            <div>
              <Button asChild className="rounded-full px-5"><Link href="/contact">Send a message <ArrowRight /></Link></Button>
            </div>
          </div>
          <ul className="divide-y divide-line border-t border-line bg-cream/60 lg:border-l lg:border-t-0">
            {[
              { i: Mail, l: "E-mail", v: company.email, p: ph.email, href: company.email ? `mailto:${company.email}` : undefined },
              { i: Phone, l: "Phone", v: company.phone, p: ph.phone, href: company.phone ? `tel:${company.phone.replace(/\s/g, "")}` : undefined },
              { i: MapPin, l: "Address", v: company.address, p: ph.address, href: undefined },
            ].map(({ i: Icon, l, v, p, href }) => (
              <li key={l} className="flex items-start gap-4 px-8 py-6 md:px-10">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-paper text-forest-700 shadow-card ring-1 ring-line"><Icon className="size-5" aria-hidden /></span>
                <div className="min-w-0 pt-0.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{l}</p>
                  {v ? (
                    href ? <a href={href} className="mt-1 block break-words font-medium text-ink transition-colors hover:text-forest-700">{v}</a> : <p className="mt-1 break-words font-medium text-ink">{v}</p>
                  ) : (
                    <p className="mt-1 text-sm italic text-ink-muted">{p}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
