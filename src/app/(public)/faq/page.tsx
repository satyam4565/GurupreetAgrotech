import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MessageSquare } from "lucide-react";
import { PageBanner } from "@/components/site/parts";
import { FaqAccordion } from "@/components/site/faq-accordion";
import { Button } from "@/components/ui/button";
import { faqs } from "@/lib/config/company";

export const metadata: Metadata = { title: "FAQ" };
export const revalidate = 60;

export default function FaqPage() {
  return (
    <>
      <PageBanner eyebrow="FAQ" title="Frequently asked questions">How registration, sale authorization and approvals work.</PageBanner>
      <section className="container-page max-w-4xl py-12 md:py-16">
        <FaqAccordion groups={faqs} />

        <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-2xl border border-forest-100 bg-forest-50/70 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-paper text-forest-700 shadow-card ring-1 ring-forest-100">
              <MessageSquare className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-xl text-forest-900">Still have a question?</h2>
              <p className="mt-1 text-sm text-ink-soft">Send us a message and the company will get back to you.</p>
            </div>
          </div>
          <Button asChild className="shrink-0 rounded-full px-6">
            <Link href="/contact">Contact the company <ArrowRight /></Link>
          </Button>
        </div>
      </section>
    </>
  );
}
