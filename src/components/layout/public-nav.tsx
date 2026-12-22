"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import * as D from "@radix-ui/react-dialog";
import { ArrowRight, ChevronRight, Menu, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";
import { ThemeLangControls } from "@/components/layout/theme-lang-controls";
import { cn } from "@/lib/utils";

type Props = {
  name: string;
  hasLogo: boolean;
  links: readonly { href: string; label: string }[];
  user: { name: string; home: string } | null;
};

export function PublicNav({ name, hasLogo, links, user }: Props) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const setOpen = (next: boolean) => setOpenPath(next ? pathname : null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const cta = user ? { href: user.home, label: "My dashboard" } : { href: "/login", label: "Customer portal" };

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b bg-cream/90 backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-200 ease-out supports-[backdrop-filter]:bg-cream/80",
        scrolled ? "border-line shadow-[0_6px_20px_-12px_rgb(20_51_35/0.18)]" : "border-transparent",
      )}
    >
      <div className="container-page flex h-[4.25rem] items-center justify-between gap-4">
        <Logo name={name} hasLogo={hasLogo} />

        <nav aria-label="Main" className="hidden items-center gap-0.5 lg:flex">
          {links.map((l) => {
            const on = active(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "relative whitespace-nowrap rounded-full px-2.5 py-2 text-sm font-medium transition-all duration-200 ease-out xl:px-3.5",
                  on ? "bg-forest-900/[0.06] text-forest-900" : "text-ink-soft hover:bg-forest-900/[0.04] hover:text-forest-900",
                )}
              >
                {l.label}
                <span
                  className={cn(
                    "absolute inset-x-0 -bottom-[3px] mx-auto h-[3px] w-5 rounded-full bg-leaf-500 transition-all duration-200 ease-out",
                    on ? "opacity-100" : "scale-x-0 opacity-0",
                  )}
                  aria-hidden
                />
              </Link>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <ThemeLangControls />
          {/* Compact icon on narrower laptops; full label from xl up so nothing ever wraps. */}
          <Button asChild size="icon" variant="outline" className="rounded-full xl:hidden">
            <Link href="/verify" aria-label="Verify authorization" title="Verify authorization"><ShieldCheck /></Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="hidden h-9 rounded-full px-3.5 xl:inline-flex">
            <Link href="/verify"><ShieldCheck className="text-forest-600" />Verify authorization</Link>
          </Button>
          <Button asChild size="sm" className="h-9 rounded-full px-4">
            <Link href={cta.href}>{cta.label}<ArrowRight className="-mr-0.5" /></Link>
          </Button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeLangControls />
          <D.Root open={open} onOpenChange={setOpen}>
            <D.Trigger asChild>
              <Button variant="outline" size="icon" className="size-9 rounded-full" aria-label="Open menu">
                <Menu className="!size-5" />
              </Button>
            </D.Trigger>
          <D.Portal>
            <D.Overlay className="drawer-overlay fixed inset-0 z-50 bg-forest-950/50 backdrop-blur-[2px]" />
            <D.Content className="drawer-panel fixed inset-y-0 right-0 z-50 flex w-[min(22rem,88vw)] flex-col bg-cream shadow-pop outline-none">
              <D.Title className="sr-only">Menu</D.Title>
              <D.Description className="sr-only">Site navigation</D.Description>
              <div className="flex h-[4.25rem] items-center justify-between border-b border-line px-5">
                <Logo name={name} hasLogo={hasLogo} />
                <D.Close asChild>
                  <Button variant="ghost" size="icon" className="-mr-2 rounded-full" aria-label="Close menu"><X className="!size-5" /></Button>
                </D.Close>
              </div>
              <nav aria-label="Mobile" className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
                {links.map((l) => {
                  const on = active(l.href);
                  return (
                    <Link
                      key={l.href}
                      href={l.href}
                      aria-current={on ? "page" : undefined}
                      className={cn(
                        "flex min-h-14 items-center justify-between rounded-xl px-4 text-[17px] font-medium transition-colors duration-200",
                        on ? "bg-paper text-forest-900 shadow-card ring-1 ring-line" : "text-ink-soft hover:bg-paper/70 hover:text-forest-900",
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <span className={cn("size-1.5 rounded-full", on ? "bg-leaf-500" : "bg-transparent")} aria-hidden />
                        {l.label}
                      </span>
                      <ChevronRight className="size-4 text-ink-muted" aria-hidden />
                    </Link>
                  );
                })}
              </nav>
              <div className="space-y-2.5 border-t border-line bg-paper/60 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <Button asChild size="lg" variant="outline" className="w-full rounded-xl">
                  <Link href="/verify"><ShieldCheck className="text-forest-600" />Verify authorization</Link>
                </Button>
                <Button asChild size="lg" className="w-full rounded-xl">
                  <Link href={cta.href}>{cta.label}<ArrowRight /></Link>
                </Button>
              </div>
            </D.Content>
          </D.Portal>
        </D.Root>
        </div>
      </div>
    </header>
  );
}
