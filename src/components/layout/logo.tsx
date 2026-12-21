import Link from "next/link";
import { cn } from "@/lib/utils";

/** Brand mark: an original sprout-in-a-seal drawn in SVG (replaceable by an uploaded logo). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9 shrink-0", className)} aria-hidden>
      <rect width="40" height="40" rx="10" fill="var(--color-forest-800)" />
      <path d="M20 31V19" stroke="#dbeadf" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M20 21c0-5.2-3.6-8.6-9-8.6 0 5.2 3.6 8.6 9 8.6Z" fill="#8bb24a" />
      <path d="M20 18c0-4.4 3.2-7.4 8.6-7.4 0 4.4-3.2 7.4-8.6 7.4Z" fill="#dbeadf" />
      <path d="M13 31h14" stroke="#8bb24a" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ name, hasLogo, href = "/", tone = "dark", compact = false }: {
  name: string; hasLogo?: boolean; href?: string; tone?: "dark" | "light"; compact?: boolean;
}) {
  const [first, ...rest] = name.split(/\s+/);
  return (
    <Link href={href} className="group inline-flex min-w-0 items-center gap-2.5" aria-label={`${name} — home`}>
      {hasLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/api/media/logo" alt="" className="size-9 shrink-0 rounded-md object-contain" />
      ) : (
        <LogoMark />
      )}
      {!compact && (
        <span className={cn("min-w-0 leading-tight", tone === "light" ? "text-white" : "text-forest-900")}>
          <span className="block truncate text-[15px] font-semibold tracking-tight">{first}</span>
          <span className={cn("block truncate text-[10.5px] font-medium uppercase tracking-[0.12em]", tone === "light" ? "text-forest-200" : "text-ink-muted")}>
            {rest.join(" ")}
          </span>
        </span>
      )}
    </Link>
  );
}
