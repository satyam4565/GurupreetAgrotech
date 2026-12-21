import Link from "next/link";
import { ArrowRight, ChevronRight, Leaf, Sprout } from "lucide-react";
import { cn } from "@/lib/utils";

export { DraftNotice } from "@/components/site/draft-notice";

export function Eyebrow({ children, tone = "light", className }: { children: React.ReactNode; tone?: "light" | "dark"; className?: string }) {
  return (
    <p className={cn(
      "mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em]",
      tone === "light" ? "text-leaf-600" : "text-leaf-400",
      className,
    )}>
      <span className={cn("h-px w-6", tone === "light" ? "bg-leaf-500" : "bg-leaf-400")} aria-hidden />
      {children}
    </p>
  );
}

export function SectionHeading({ eyebrow, title, children, align = "left", className }: {
  eyebrow?: string; title: string; children?: React.ReactNode; align?: "left" | "center"; className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && <Eyebrow className={align === "center" ? "justify-center" : undefined}>{eyebrow}</Eyebrow>}
      <h2 className="font-display text-[2rem] leading-[1.1] text-forest-900 md:text-[2.5rem]">{title}</h2>
      {children && <p className={cn("measure mt-4 text-base leading-relaxed text-ink-soft md:text-[17px]", align === "center" && "mx-auto")}>{children}</p>}
    </div>
  );
}

/** Dark forest page header with radial lighting and a breadcrumb trail. */
export function PageBanner({ title, children, eyebrow }: { title: string; children?: React.ReactNode; eyebrow?: string }) {
  const crumb = eyebrow ?? title;
  return (
    <section className="relative isolate overflow-hidden bg-forest-900 text-white">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(60%_120%_at_88%_-10%,rgb(163_201_98/0.22),transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(50%_90%_at_-5%_110%,rgb(61_122_84/0.55),transparent_65%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.035)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(70%_80%_at_70%_20%,#000,transparent)]" />
        <div className="grain absolute inset-0 opacity-[0.07]" />
      </div>
      <div className="container-page relative py-14 md:py-20">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-forest-200">
            <li><Link href="/" className="rounded transition-colors duration-200 hover:text-white">Home</Link></li>
            <li aria-hidden><ChevronRight className="size-3.5 text-forest-300/70" /></li>
            <li aria-current="page" className="font-medium text-leaf-400">{crumb}</li>
          </ol>
        </nav>
        <h1 className="mt-4 max-w-3xl font-display text-[2.4rem] leading-[1.08] md:text-[3.25rem]">{title}</h1>
        {children && <p className="measure mt-4 text-[17px] leading-relaxed text-forest-100/85 md:text-lg">{children}</p>}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-leaf-400/40 to-transparent" aria-hidden />
    </section>
  );
}

/** Product artwork when no photo has been uploaded: a designed media frame, never an empty box. */
export function ProductImage({ id, hasImage, name, className }: { id: string; hasImage: boolean; name: string; className?: string }) {
  if (hasImage) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/api/media/product/${id}`} alt={name} loading="lazy" className={cn("size-full object-cover", className)} />;
  }
  return (
    <div
      className={cn("relative flex size-full items-center justify-center overflow-hidden bg-[radial-gradient(120%_90%_at_30%_10%,#ffffff_0%,#eef4ea_45%,#dfeadb_100%)]", className)}
      role="img"
      aria-label={`${name} — photo not yet added`}
    >
      <svg className="absolute inset-0 size-full text-forest-300/45" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <ellipse key={i} cx="200" cy="330" rx={90 + i * 52} ry={60 + i * 40} fill="none" stroke="currentColor" strokeWidth="1" />
        ))}
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-forest-200/35 to-transparent" aria-hidden />
      <span className="relative flex size-[4.5rem] items-center justify-center rounded-full bg-paper/85 text-forest-700 shadow-[0_8px_24px_-8px_rgb(20_51_35/0.25)] ring-1 ring-forest-200/80 backdrop-blur-sm">
        <span className="absolute inset-1.5 rounded-full border border-dashed border-forest-200" aria-hidden />
        <Sprout className="relative size-8" strokeWidth={1.6} aria-hidden />
      </span>
    </div>
  );
}

export function ProductCard({ p }: { p: { id: string; slug: string; name: string; summary: string; imageKey: string | null; category: { name: string } } }) {
  return (
    <Link
      href={`/products/${p.slug}`}
      className="group flex h-full flex-col rounded-2xl border border-line bg-paper p-2 shadow-card transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-forest-200 hover:shadow-lift"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-forest-50">
        <ProductImage id={p.id} hasImage={!!p.imageKey} name={p.name} className="transition-transform duration-500 ease-out group-hover:scale-[1.05]" />
        <span className="absolute left-3 top-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1 truncate rounded-full bg-paper/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-forest-800 shadow-card ring-1 ring-black/5 backdrop-blur">
          <Leaf className="size-3 shrink-0 text-leaf-600" aria-hidden />
          <span className="truncate">{p.category.name}</span>
        </span>
      </div>
      <div className="flex flex-1 flex-col px-3 pb-2 pt-4">
        <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug text-ink transition-colors group-hover:text-forest-800">{p.name}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-muted">{p.summary}</p>
        <div className="mt-auto pt-4">
          <span className="flex items-center justify-between border-t border-line pt-3.5 text-sm font-medium text-forest-800">
            View details
            <span className="flex size-8 items-center justify-center rounded-full bg-forest-50 text-forest-800 transition-all duration-200 ease-out group-hover:bg-forest-800 group-hover:text-white">
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}
