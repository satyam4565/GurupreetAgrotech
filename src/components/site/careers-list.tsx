"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Briefcase, Building2, Calendar, MapPin, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { EmploymentType } from "@/generated/prisma/enums";
import { employmentTypeLabel } from "@/lib/status";

export type CareerJobItem = {
  id: string;
  slug: string;
  title: string;
  department: string | null;
  location: string;
  employmentType: EmploymentType;
  closesLabel: string | null;
};

const typeBadgeTone: Record<EmploymentType, string> = {
  FULL_TIME: "bg-forest-50 text-forest-800 ring-forest-200",
  PART_TIME: "bg-info-bg text-info-fg ring-[#c3d6ea]",
  CONTRACT: "bg-warn-bg text-warn-fg ring-[#ecd7a6]",
  INTERNSHIP: "bg-[#f1f6e6] text-leaf-700 ring-leaf-300",
};

export function CareersList({ jobs }: { jobs: CareerJobItem[] }) {
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [query, setQuery] = useState("");

  const availableTypes = useMemo(() => {
    const seen = new Set<EmploymentType>();
    for (const j of jobs) seen.add(j.employmentType);
    return Array.from(seen);
  }, [jobs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((j) => {
      if (selectedType !== "ALL" && j.employmentType !== selectedType) return false;
      if (!q) return true;
      return (
        j.title.toLowerCase().includes(q) ||
        (j.department?.toLowerCase().includes(q) ?? false) ||
        j.location.toLowerCase().includes(q)
      );
    });
  }, [jobs, selectedType, query]);

  if (jobs.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line-strong bg-paper px-6 py-16 text-center shadow-card">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-forest-50 text-forest-700 ring-1 ring-forest-100">
          <Briefcase className="size-6" aria-hidden />
        </span>
        <h2 className="mt-5 font-display text-2xl text-forest-900">No open positions right now</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
          There are no vacancies at the moment. You can still reach us through the Contact page.
        </p>
        <Button asChild variant="outline" className="mt-6 rounded-full">
          <Link href="/contact">Contact the company <ArrowRight /></Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by role, department or city..."
            aria-label="Filter open roles"
            className="h-10 w-full rounded-xl border border-line bg-cream/60 pl-10 pr-8 text-sm text-ink placeholder:text-ink-muted/80 transition-all duration-200 focus:border-forest-700 focus:bg-paper focus:outline-none focus:ring-2 focus:ring-forest-800/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-forest-50 hover:text-ink"
              aria-label="Clear filter"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by employment type">
          <button
            type="button"
            onClick={() => setSelectedType("ALL")}
            aria-pressed={selectedType === "ALL"}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ease-out",
              selectedType === "ALL"
                ? "bg-forest-800 text-white shadow-card"
                : "border border-line bg-cream/50 text-ink-soft hover:border-forest-200 hover:bg-forest-50/70 hover:text-forest-900",
            )}
          >
            All roles ({jobs.length})
          </button>
          {availableTypes.map((t) => {
            const on = selectedType === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedType(on ? "ALL" : t)}
                aria-pressed={on}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ease-out",
                  on
                    ? "bg-forest-800 text-white shadow-card"
                    : "border border-line bg-cream/50 text-ink-soft hover:border-forest-200 hover:bg-forest-50/70 hover:text-forest-900",
                )}
              >
                {employmentTypeLabel[t]}
              </button>
            );
          })}
        </div>
      </div>

      {/* List or no-match state */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-paper px-6 py-14 text-center shadow-card">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-forest-50 text-forest-700 ring-1 ring-forest-100">
            <Search className="size-5" aria-hidden />
          </span>
          <h2 className="mt-4 font-display text-xl text-forest-900">No open roles matching your filter</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-muted">
            Try clearing your search or selecting another employment type to see all current openings.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-5 rounded-full"
            onClick={() => {
              setQuery("");
              setSelectedType("ALL");
            }}
          >
            Reset filters
          </Button>
        </div>
      ) : (
        <ul className="grid gap-4">
          {filtered.map((j) => (
            <li key={j.id}>
              <Link
                href={`/careers/${j.slug}`}
                className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-line bg-paper p-6 shadow-card transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-forest-200 hover:shadow-lift sm:flex-row sm:items-center sm:justify-between"
              >
                <span
                  className="absolute inset-y-0 left-0 w-1 bg-transparent transition-colors duration-200 ease-out group-hover:bg-leaf-500"
                  aria-hidden
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
                        typeBadgeTone[j.employmentType],
                      )}
                    >
                      {employmentTypeLabel[j.employmentType]}
                    </span>
                    {j.department && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-0.5 text-xs font-medium text-ink-soft ring-1 ring-inset ring-line">
                        <Building2 className="size-3 text-ink-muted" aria-hidden />
                        {j.department}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-3 text-lg font-semibold text-ink transition-colors duration-200 group-hover:text-forest-800">
                    {j.title}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-ink-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-4 text-forest-600" aria-hidden />
                      {j.location}
                    </span>
                    {j.closesLabel && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="size-4 text-forest-600" aria-hidden />
                        Apply by {j.closesLabel}
                      </span>
                    )}
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-line bg-cream/60 px-4 py-2 text-sm font-medium text-forest-800 transition-all duration-200 ease-out group-hover:border-forest-800 group-hover:bg-forest-800 group-hover:text-white sm:self-center">
                  View and apply
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
