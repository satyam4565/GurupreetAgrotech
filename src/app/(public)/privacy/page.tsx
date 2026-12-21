import type { Metadata } from "next";
import { DraftNotice, PageBanner } from "@/components/site/parts";
import { defaultLegal } from "@/lib/config/legal";
import { getPage } from "@/lib/services/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: defaultLegal.privacy.title };

export default async function PrivacyPage() {
  const stored = await getPage("privacy");
  const page = stored ?? defaultLegal.privacy;
  return (
    <>
      <PageBanner title={page.title} />
      <section className="container-page max-w-3xl py-10">
        <DraftNotice>Draft content: this page is starter text awaiting review by the company and its legal adviser. It does not constitute an official legal commitment.</DraftNotice>
        <div className="mt-8 space-y-4 text-[15px] leading-relaxed text-ink-soft">
          {page.body.split(/\n{2,}/).map((para, i) => {
            const first = para.split("\n")[0];
            const isHeading = /^\d+\.\s/.test(first) && para.includes("\n");
            return isHeading ? (
              <div key={i}><h2 className="mb-1 text-base font-semibold text-ink">{first}</h2><p className="whitespace-pre-line">{para.split("\n").slice(1).join("\n")}</p></div>
            ) : (
              <p key={i} className="whitespace-pre-line">{para}</p>
            );
          })}
        </div>
      </section>
    </>
  );
}
