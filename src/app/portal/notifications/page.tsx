import type { Metadata } from "next";
import { requireCustomer } from "@/lib/auth/guards";
import { listNotifications, unreadCount } from "@/lib/services/notifications";
import { clampPage } from "@/lib/services/query";
import { timeAgo } from "@/lib/dates";
import { PageHeader } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { Card } from "@/components/ui/card";
import { NotificationsPanel } from "@/components/shared/notifications-panel";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

export default async function PortalNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ unread?: string; page?: string }>;
}) {
  const user = await requireCustomer();
  const sp = await searchParams;
  const unreadOnly = sp.unread === "1";
  const page = clampPage(sp.page);
  const pageSize = 20;

  const [unread, res] = await Promise.all([
    unreadCount(user.id),
    listNotifications(user.id, { page, pageSize, unreadOnly }),
  ]);

  const pageCount = Math.max(1, Math.ceil(res.total / pageSize));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Notifications"
        description="Updates on your sale authorization requests and approvals."
      />

      <NotificationsPanel
        items={res.items.map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          href: n.href,
          readAt: n.readAt ? n.readAt.toISOString() : null,
          timeLabel: timeAgo(n.createdAt),
        }))}
        unreadCount={unread}
        unreadOnly={unreadOnly}
        basePath="/portal/notifications"
      />

      {pageCount > 1 && (
        <Card className="overflow-hidden">
          <Pagination
            page={page}
            pageCount={pageCount}
            total={res.total}
            pageSize={pageSize}
            basePath="/portal/notifications"
            params={{ unread: unreadOnly ? "1" : undefined }}
          />
        </Card>
      )}
    </div>
  );
}
