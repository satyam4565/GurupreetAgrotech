import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Server-rendered pagination that preserves every other query parameter. */
export function Pagination({ page, pageCount, total, pageSize, basePath, params }: {
  page: number; pageCount: number; total: number; pageSize: number; basePath: string; params: Record<string, string | undefined>;
}) {
  if (total === 0) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const btn = "inline-flex h-10 min-w-10 items-center justify-center rounded-lg border border-line-strong bg-paper px-3 text-sm font-medium text-ink-soft hover:bg-forest-50";
  const off = "pointer-events-none opacity-45";
  return (
    <nav aria-label="Pagination" className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 sm:flex-row">
      <p className="text-sm text-ink-muted tabular">Showing {from}–{to} of {total}</p>
      <div className="flex items-center gap-2">
        <Link href={href(page - 1)} aria-disabled={page <= 1} tabIndex={page <= 1 ? -1 : undefined} className={cn(btn, page <= 1 && off)} prefetch={false}>
          <ChevronLeft className="size-4" aria-hidden /> Previous
        </Link>
        <span className="px-2 text-sm text-ink-muted tabular">Page {page} of {pageCount}</span>
        <Link href={href(page + 1)} aria-disabled={page >= pageCount} tabIndex={page >= pageCount ? -1 : undefined} className={cn(btn, page >= pageCount && off)} prefetch={false}>
          Next <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>
    </nav>
  );
}
