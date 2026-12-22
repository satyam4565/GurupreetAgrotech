"use client";

import { Moon, Sun } from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { cn } from "@/lib/utils";

/**
 * Compact Language (EN | हिं) + Night Mode (Sun/Moon) switcher.
 * Used in both the PublicNav header and Portal/Admin top bar.
 */
export function ThemeLangControls({ className }: { className?: string }) {
  const { theme, toggleTheme, lang, setLang } = usePreferences();

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)} data-no-translate>
      <div
        role="group"
        aria-label="Language"
        suppressHydrationWarning
        className="inline-flex h-9 items-center rounded-full border border-line-strong bg-paper p-0.5 text-xs font-semibold shadow-card"
      >
        <button
          type="button"
          onClick={() => setLang("en")}
          aria-pressed={lang === "en"}
          className={cn(
            "rounded-full px-2.5 py-1 transition-colors duration-200",
            lang === "en"
              ? "bg-forest-800 text-white"
              : "text-ink-soft hover:text-ink",
          )}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setLang("hi")}
          aria-pressed={lang === "hi"}
          className={cn(
            "rounded-full px-2.5 py-1 transition-colors duration-200",
            lang === "hi"
              ? "bg-forest-800 text-white"
              : "text-ink-soft hover:text-ink",
          )}
        >
          हिं
        </button>
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        suppressHydrationWarning
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        title={theme === "dark" ? "Light mode" : "Dark mode"}
        className="flex size-9 items-center justify-center rounded-full border border-line-strong bg-paper text-ink-soft shadow-card transition-all duration-200 ease-out hover:border-forest-300 hover:bg-forest-50 hover:text-forest-900"
      >
        {theme === "dark" ? (
          <Sun className="size-4 text-leaf-400" aria-hidden />
        ) : (
          <Moon className="size-4" aria-hidden />
        )}
      </button>
    </div>
  );
}
