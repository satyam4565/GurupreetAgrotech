import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { requireAdmin } from "@/lib/auth/guards";
import { getCompanyProfile } from "@/lib/services/settings";
import { unreadCount } from "@/lib/services/notifications";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [company, unread, pending, newMessages, newApps] = await Promise.all([
    getCompanyProfile(),
    unreadCount(user.id),
    db.saleAuthorizationRequest.count({ where: { status: "PENDING_REVIEW" } }),
    db.contactMessage.count({ where: { status: "NEW" } }),
    db.jobApplication.count({ where: { status: "NEW" } }),
  ]);
  const items: NavItem[] = [
    { href: "/admin", label: "Dashboard", icon: "dashboard", exact: true },
    { href: "/admin/requests", label: "Authorization Requests", icon: "review", badge: pending },
    { href: "/admin/customers", label: "Customers", icon: "customers" },
    { href: "/admin/products", label: "Products", icon: "products" },
    { href: "/admin/reports", label: "Reports", icon: "reports" },
    { href: "/admin/jobs", label: "Job Postings", icon: "jobs" },
    { href: "/admin/applications", label: "Job Applications", icon: "applications", badge: newApps },
    { href: "/admin/messages", label: "Contact Messages", icon: "messages", badge: newMessages },
    { href: "/admin/notifications", label: "Notifications", icon: "notifications", badge: unread },
    { href: "/admin/settings", label: "Settings", icon: "settings" },
  ];
  return (
    <DashboardShell
      area="admin"
      companyName={company.name}
      hasLogo={company.hasLogo}
      items={items}
      user={{ name: user.name, email: user.email }}
      unread={unread}
      notificationsHref="/admin/notifications"
    >
      {children}
    </DashboardShell>
  );
}
