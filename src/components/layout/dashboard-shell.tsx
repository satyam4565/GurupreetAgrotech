"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import * as D from "@radix-ui/react-dialog";
import { Bell, LogOut, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";
import { ThemeLangControls } from "@/components/layout/theme-lang-controls";
import { cn, initials } from "@/lib/utils";
import { logoutAction } from "@/actions/auth";
import { navIcons, type NavIconName } from "@/components/layout/nav-icons";

export type NavItem = { href: string; label: string; icon: NavIconName; exact?: boolean; badge?: number };

type Props = {
  area: "portal" | "admin";
  companyName: string;
  hasLogo: boolean;
  items: NavItem[];
  user: { name: string; email: string };
  unread: number;
  notificationsHref: string;
  children: React.ReactNode;
};

function NavList({ items, pathname, onNavigate }: { items: NavItem[]; pathname: string; onNavigate?: () => void }) {
  return (
    <ul className="space-y-0.5">
      {items.map((it) => {
        const Icon = navIcons[it.icon];
        const active = it.exact ? pathname === it.href : pathname === it.href || pathname.startsWith(it.href + "/");
        return (
          <li key={it.href}>
            <Link
              href={it.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors md:min-h-10",
                active ? "bg-forest-700 text-white shadow-card" : "text-forest-100/90 hover:bg-forest-800 hover:text-white",
              )}
            >
              <Icon className="size-[18px] shrink-0" aria-hidden />
              <span className="flex-1 truncate">{it.label}</span>
              {!!it.badge && it.badge > 0 && (
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold tabular", active ? "bg-white/20 text-white" : "bg-leaf-500 text-white")}>
                  {it.badge > 99 ? "99+" : it.badge}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function DashboardShell({ area, companyName, hasLogo, items, user, unread, notificationsHref, children }: Props) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const setOpen = (next: boolean) => setOpenPath(next ? pathname : null);

  const sidebar = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-forest-900 text-white">
      <div className="px-4 pb-4 pt-5">
        <Logo name={companyName} hasLogo={hasLogo} href={area === "admin" ? "/admin" : "/portal"} tone="light" />
        <p className="mt-3 inline-block rounded-md bg-forest-800 px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-forest-200">
          {area === "admin" ? "Administration" : "Customer portal"}
        </p>
      </div>
      <nav aria-label={area === "admin" ? "Admin" : "Portal"} className="flex-1 overflow-y-auto px-3 pb-4">
        <NavList items={items} pathname={pathname} onNavigate={onNavigate} />
      </nav>
      <div className="border-t border-forest-800 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-forest-700 text-xs font-semibold" aria-hidden>{initials(user.name)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-forest-300">{user.email}</p>
          </div>
        </div>
        <form action={logoutAction}>
          <button type="submit" className="mt-1 flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-forest-100/90 hover:bg-forest-800 hover:text-white md:min-h-10">
            <LogOut className="size-[18px]" aria-hidden /> Sign out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16.5rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh lg:block">{sidebar()}</aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-paper/90 px-3 backdrop-blur sm:px-5 lg:h-16">
          <D.Root open={open} onOpenChange={setOpen}>
            <D.Trigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation"><Menu className="!size-5" /></Button>
            </D.Trigger>
            <D.Portal>
              <D.Overlay className="fixed inset-0 z-50 bg-forest-950/50" />
              <D.Content className="fixed inset-y-0 left-0 z-50 w-[min(18rem,86vw)] shadow-pop">
                <D.Title className="sr-only">Navigation</D.Title>
                <D.Description className="sr-only">Dashboard navigation</D.Description>
                {sidebar(() => setOpen(false))}
                <D.Close asChild>
                  <Button variant="ghost" size="icon" aria-label="Close navigation" className="absolute right-2 top-3 text-white hover:bg-forest-800 hover:text-white"><X className="!size-5" /></Button>
                </D.Close>
              </D.Content>
            </D.Portal>
          </D.Root>

          <div className="flex-1 lg:hidden"><span className="text-sm font-semibold text-forest-900">{area === "admin" ? "Administration" : "Customer portal"}</span></div>
          <div className="hidden flex-1 lg:block" />

          <ThemeLangControls />

          <Button asChild variant="ghost" size="icon" className="relative" >
            <Link href={notificationsHref} aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
              <Bell className="!size-5" />
              {unread > 0 && (
                <span className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-[#c4574a] px-1 text-[10px] font-bold leading-4 text-white tabular">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
          </Button>
        </header>
        <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
