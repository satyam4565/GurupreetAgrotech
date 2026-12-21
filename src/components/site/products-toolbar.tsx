"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Category = { id: string; slug: string; name: string };

export function ProductsToolbar({
  categories,
  initialQuery,
  initialCategory,
  total,
}: {
  categories: Category[];
  initialQuery?: string;
  initialCategory?: string;
  total: number;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery ?? "");
  const [pending, startTransition] = useTransition();

  const navigate = (nextQ: string, nextCat: string) => {
    const sp = new URLSearchParams();
    const trimmed = nextQ.trim();
    if (trimmed) sp.set("q", trimmed);
    if (nextCat) sp.set("category", nextCat);
    const qs = sp.toString();
    startTransition(() => {
      router.push(qs ? `/products?${qs}` : "/products");
    });
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(query, initialCategory ?? "");
  };

  const hasFilters = Boolean(initialQuery || initialCategory);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-paper p-2.5 shadow-lift sm:rounded-full sm:p-2">
        <form role="search" onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            {pending ? (
              <Loader2 className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 animate-spin text-forest-600" aria-hidden />
            ) : (
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
            )}
            <input
              type="search"
              name="q"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products or product code..."
              aria-label="Search products"
              className="h-11 w-full rounded-xl bg-transparent pl-11 pr-10 text-[15px] text-ink placeholder:text-ink-muted/80 focus:outline-none sm:rounded-full"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  if (initialQuery) navigate("", initialCategory ?? "");
                }}
                className="absolute right-2.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-forest-50 hover:text-ink"
                aria-label="Clear search text"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>

          <div className="hidden h-7 w-px bg-line sm:block" aria-hidden />

          <div className="relative sm:w-52">
            <SlidersHorizontal className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-forest-600" aria-hidden />
            <select
              name="category"
              value={initialCategory ?? ""}
              onChange={(e) => navigate(query, e.target.value)}
              aria-label="Filter by category"
              className="h-11 w-full appearance-none rounded-xl bg-cream/70 pl-10 pr-9 text-sm font-medium text-ink transition-colors hover:bg-forest-50/70 focus:outline-none focus:ring-2 focus:ring-forest-800/20 sm:rounded-full sm:bg-transparent"
              style={{
                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236d756f' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                backgroundSize: "16px",
                backgroundPosition: "right 0.75rem center",
                backgroundRepeat: "no-repeat",
              }}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-forest-800 px-6 text-sm font-medium text-white shadow-card transition-all duration-200 ease-out hover:bg-forest-900 active:scale-[0.98] disabled:opacity-60 sm:rounded-full"
          >
            Search
          </button>
        </form>
      </div>

      {/* Category quick pills & active status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick category filter">
          <button
            type="button"
            onClick={() => navigate(query, "")}
            aria-pressed={!initialCategory}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ease-out",
              !initialCategory
                ? "bg-forest-800 text-white shadow-card"
                : "border border-line bg-paper text-ink-soft hover:border-forest-200 hover:bg-forest-50/70 hover:text-forest-900",
            )}
          >
            All
          </button>
          {categories.map((c) => {
            const on = initialCategory === c.slug;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate(query, on ? "" : c.slug)}
                aria-pressed={on}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ease-out",
                  on
                    ? "bg-forest-800 text-white shadow-card"
                    : "border border-line bg-paper text-ink-soft hover:border-forest-200 hover:bg-forest-50/70 hover:text-forest-900",
                )}
              >
                {c.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs text-ink-muted">
          <span className="tabular">{total} {total === 1 ? "product" : "products"}</span>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                navigate("", "");
              }}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-1 font-medium text-forest-800 transition-colors hover:border-forest-200 hover:bg-forest-50"
            >
              <X className="size-3" aria-hidden /> Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
