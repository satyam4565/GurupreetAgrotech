"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { HI_DICTIONARY, type Lang } from "@/lib/i18n/dictionary";

export type Theme = "light" | "dark";

type PrefsContextValue = {
  theme: Theme;
  toggleTheme: () => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
};

const PrefsContext = createContext<PrefsContextValue>({
  theme: "light",
  toggleTheme: () => {},
  lang: "en",
  setLang: () => {},
  toggleLang: () => {},
});

export function usePreferences() {
  return useContext(PrefsContext);
}

const origTextMap = new WeakMap<Text, string>();
const origPlaceholderMap = new WeakMap<HTMLElement, string>();

function applyLanguageToSubtree(root: Node, lang: Lang) {
  if (typeof document === "undefined") return;

  // Text nodes
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const textNode = node as Text;
    const parent = textNode.parentElement;
    if (!parent) continue;
    const tag = parent.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "CODE" || tag === "TEXTAREA") continue;
    if (parent.closest("[data-no-translate]")) continue;

    if (!origTextMap.has(textNode)) {
      const raw = textNode.nodeValue ?? "";
      const trimmed = raw.trim();
      if (!trimmed || !(trimmed in HI_DICTIONARY)) continue;
      origTextMap.set(textNode, raw);
    }

    const original = origTextMap.get(textNode);
    if (original === undefined) continue;
    if (lang === "en") {
      if (textNode.nodeValue !== original) textNode.nodeValue = original;
    } else {
      const trimmed = original.trim();
      const translated = HI_DICTIONARY[trimmed];
      if (translated) {
        const next = original.replace(trimmed, translated);
        if (textNode.nodeValue !== next) textNode.nodeValue = next;
      }
    }
  }

  // Input/textarea placeholders
  if (root instanceof Element || root instanceof Document) {
    const inputs = root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input[placeholder], textarea[placeholder]");
    inputs.forEach((el) => {
      if (el.closest("[data-no-translate]")) return;
      if (!origPlaceholderMap.has(el)) {
        const ph = el.getAttribute("placeholder") ?? "";
        if (!ph || !(ph in HI_DICTIONARY)) return;
        origPlaceholderMap.set(el, ph);
      }
      const orig = origPlaceholderMap.get(el);
      if (!orig) return;
      const target = lang === "hi" ? HI_DICTIONARY[orig] ?? orig : orig;
      if (el.getAttribute("placeholder") !== target) el.setAttribute("placeholder", target);
    });
  }
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof document !== "undefined") {
      return document.documentElement.classList.contains("dark") ? "dark" : "light";
    }
    return "light";
  });

  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("ga-lang");
        if (saved === "hi" || saved === "en") return saved;
      } catch { /* ignore */ }
    }
    return "en";
  });

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      try { localStorage.setItem("ga-theme", next); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem("ga-lang", next);
      document.cookie = `ga-lang=${next}; path=/; max-age=31536000; samesite=lax`;
    } catch { /* ignore */ }
    document.documentElement.lang = next === "hi" ? "hi-IN" : "en-IN";
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "en" ? "hi" : "en");
  }, [lang, setLang]);

  // Apply language on mount, on toggle, and when client navigation updates the DOM.
  useEffect(() => {
    document.documentElement.lang = lang === "hi" ? "hi-IN" : "en-IN";
    applyLanguageToSubtree(document.body, lang);

    if (lang === "en") return;
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "childList") {
          m.addedNodes.forEach((n) => {
            if (n.nodeType === Node.ELEMENT_NODE || n.nodeType === Node.TEXT_NODE) {
              applyLanguageToSubtree(n, lang);
            }
          });
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [lang]);

  return (
    <PrefsContext.Provider value={{ theme, toggleTheme, lang, setLang, toggleLang }}>
      {children}
    </PrefsContext.Provider>
  );
}
