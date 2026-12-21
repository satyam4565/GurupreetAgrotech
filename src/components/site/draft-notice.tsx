"use client";

import { useState, useSyncExternalStore } from "react";
import { Info, X } from "lucide-react";

const noopSubscribe = () => () => {};

/**
 * Slim, dismissible strip for starter/draft content notices.
 * Dismissal lasts for the browser session so it never nags.
 */
export function DraftNotice({ children }: { children: React.ReactNode }) {
  const key = `draft-notice:${typeof children === "string" ? children.slice(0, 48) : "default"}`;
  const [dismissedNow, setDismissedNow] = useState(false);

  const dismissedInStorage = useSyncExternalStore(
    noopSubscribe,
    () => {
      try { return sessionStorage.getItem(key) === "1"; } catch { return false; }
    },
    () => false,
  );

  if (dismissedNow || dismissedInStorage) return null;
  return (
    <div role="note" className="flex items-start gap-3 rounded-xl border border-[#ecdcb4] bg-[#fdf9ee] py-2.5 pl-3.5 pr-2 text-[13px] leading-relaxed text-[#6b4a12]">
      <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f6e7bf] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#7a4d0a]">
        <Info className="size-3" aria-hidden />
        Draft
      </span>
      <p className="min-w-0 flex-1 pt-px">{children}</p>
      <button
        type="button"
        onClick={() => {
          setDismissedNow(true);
          try { sessionStorage.setItem(key, "1"); } catch { /* ignore */ }
        }}
        className="flex size-7 shrink-0 items-center justify-center rounded-md text-[#8a6a2e] transition-colors duration-200 hover:bg-[#f6e7bf] hover:text-[#5a3d0c]"
        aria-label="Dismiss notice"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
