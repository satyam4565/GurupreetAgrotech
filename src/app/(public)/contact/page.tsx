import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { PageBanner } from "@/components/site/parts";
import { ContactForm } from "@/components/forms/contact-form";
import { companyConfig } from "@/lib/config/company";
import { getCompanyProfile } from "@/lib/services/settings";

export const metadata: Metadata = { title: "Contact" };
export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const c = await getCompanyProfile();
  const ph = companyConfig.placeholders;

  const items = [
    { icon: Mail, label: "E-mail", value: c.email, placeholder: ph.email, href: c.email ? `mailto:${c.email}` : undefined },
    { icon: Phone, label: "Phone", value: c.phone, placeholder: ph.phone, href: c.phone ? `tel:${c.phone.replace(/\s/g, "")}` : undefined },
    { icon: MapPin, label: "Address", value: c.address, placeholder: ph.address, href: undefined },
  ];

  return (
    <>
      <PageBanner eyebrow="Contact" title="Get in touch">Questions about products, registration or an authorization request? Send us a message.</PageBanner>

      <section className="container-page py-12 md:py-16">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Contact info sidebar */}
          <aside className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-line bg-paper p-6 shadow-card sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf-700">Company details</p>
              <h2 className="mt-2 font-display text-2xl text-forest-900">{c.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Reach out to our team for dealer onboarding, catalogue enquiries or assistance with an existing authorization request.
              </p>

              <ul className="mt-7 divide-y divide-line">
                {items.map(({ icon: Icon, label, value, placeholder, href }) => (
                  <li key={label} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700 ring-1 ring-forest-100">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
                      {value ? (
                        href ? (
                          <a href={href} className="mt-1 block break-words text-sm font-medium text-ink transition-colors hover:text-forest-700">
                            {value}
                          </a>
                        ) : (
                          <p className="mt-1 break-words text-sm font-medium text-ink">{value}</p>
                        )
                      ) : (
                        <p className="mt-1 text-sm italic text-ink-muted">{placeholder}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-start gap-3.5 rounded-2xl border border-forest-100 bg-forest-50/70 p-5 text-sm text-forest-900">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-paper text-forest-700 shadow-card ring-1 ring-forest-100">
                <ShieldCheck className="size-4" aria-hidden />
              </span>
              <p className="leading-relaxed text-ink-soft">
                Looking to confirm an authorization certificate? You can check any certificate number directly on the{" "}
                <Link href="/verify" className="font-semibold text-forest-800 underline underline-offset-4 hover:text-forest-950">Verify page</Link>.
              </p>
            </div>
          </aside>

          {/* Contact form */}
          <div className="rounded-2xl border border-line bg-paper p-6 shadow-card sm:p-8 lg:col-span-7">
            <h2 className="font-display text-2xl text-forest-900">Send a message</h2>
            <p className="mt-1.5 text-sm text-ink-muted">Fields marked with <span className="text-[#a63a2c]">*</span> are required.</p>
            <div className="mt-6">
              <ContactForm />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
