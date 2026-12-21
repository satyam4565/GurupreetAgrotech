"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type FaqGroup = {
  category: string;
  items: { q: string; a: string }[];
};

export function FaqAccordion({ groups }: { groups: FaqGroup[] }) {
  const [selected, setSelected] = useState<string>("ALL");

  const visibleGroups = selected === "ALL" ? groups : groups.filter((g) => g.category === selected);

  return (
    <div className="space-y-10">
      {/* Quick category filter bar */}
      <div
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-paper p-2.5 shadow-card"
        role="group"
        aria-label="Filter FAQ by category"
      >
        <button
          type="button"
          onClick={() => setSelected("ALL")}
          aria-pressed={selected === "ALL"}
          className={cn(
            "rounded-full px-4 py-2 text-xs font-medium transition-all duration-200 ease-out sm:text-sm",
            selected === "ALL"
              ? "bg-forest-800 text-white shadow-card"
              : "text-ink-soft hover:bg-forest-50 hover:text-forest-900",
          )}
        >
          All topics
        </button>
        {groups.map((g) => {
          const on = selected === g.category;
          return (
            <button
              key={g.category}
              type="button"
              onClick={() => setSelected(on ? "ALL" : g.category)}
              aria-pressed={on}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-medium transition-all duration-200 ease-out sm:text-sm",
                on
                  ? "bg-forest-800 text-white shadow-card"
                  : "text-ink-soft hover:bg-forest-50 hover:text-forest-900",
              )}
            >
              {g.category}
            </button>
          );
        })}
      </div>

      {/* Category sections */}
      <div className="space-y-10">
        {visibleGroups.map((g) => {
          const headingId = `faq-${g.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
          return (
            <section key={g.category} aria-labelledby={headingId}>
              <div className="mb-3.5 flex items-center gap-3">
                <span className="h-px w-5 bg-leaf-500" aria-hidden />
                <h2 id={headingId} className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf-700">
                  {g.category}
                </h2>
              </div>
              <div className="space-y-3">
                {g.items.map((f) => (
                  <details
                    key={f.q}
                    className="faq-item group overflow-hidden rounded-2xl border border-line border-l-[3px] border-l-transparent bg-paper shadow-card transition-all duration-200 ease-out hover:border-forest-200 hover:shadow-lift open:border-forest-200 open:border-l-leaf-500 open:shadow-lift"
                  >
                    <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold text-ink transition-colors duration-200 hover:bg-forest-50/40 group-open:text-forest-900 sm:px-6 sm:text-base">
                      <span>{f.q}</span>
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-cream text-ink-muted transition-all duration-200 ease-out group-hover:bg-forest-50 group-hover:text-forest-800 group-open:bg-forest-800 group-open:text-white">
                        <ChevronDown className="size-4 transition-transform duration-200 ease-out group-open:rotate-180" aria-hidden />
                      </span>
                    </summary>
                    <div className="px-5 pb-5 pt-0.5 sm:px-6 sm:pb-6">
                      <p className="measure border-t border-line/70 pt-3.5 text-sm leading-relaxed text-ink-soft sm:text-[15px]">
                        {f.a}
                      </p>
                    </div>
                  </details>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
