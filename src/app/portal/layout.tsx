import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { requireCustomer } from "@/lib/auth/guards";
import { getCompanyProfile } from "@/lib/services/settings";
import { unreadCount } from "@/lib/services/notifications";

export const dynamic = "force-dynamic";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireCustomer();
  const [company, unread] = await Promise.all([getCompanyProfile(), unreadCount(user.id)]);
  const items: NavItem[] = [
    { href: "/portal", label: "Dashboard", icon: "dashboard", exact: true },
    { href: "/portal/requests/new", label: "New Authorization Request", icon: "newRequest" },
    { href: "/portal/requests", label: "My Requests", icon: "requests", exact: false },
    { href: "/portal/products", label: "Products", icon: "products" },
    { href: "/portal/notifications", label: "Notifications", icon: "notifications", badge: unread },
    { href: "/portal/profile", label: "My Profile", icon: "profile" },
  ];
  return (
    <DashboardShell
      area="portal"
      companyName={company.name}
      hasLogo={company.hasLogo}
      items={items}
      user={{ name: user.name, email: user.email }}
      unread={unread}
      notificationsHref="/portal/notifications"
    >
      {children}
    </DashboardShell>
  );
}
