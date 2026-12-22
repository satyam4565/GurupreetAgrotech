"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Bell, CheckCheck, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/actions/admin";
import { cn } from "@/lib/utils";

export type NotificationRow = {
  id: string;
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  timeLabel: string;
};

export function NotificationsPanel({
  items,
  unreadCount,
  unreadOnly,
  basePath,
}: {
  items: NotificationRow[];
  unreadCount: number;
  unreadOnly: boolean;
  basePath: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const onMarkRead = (id: string) => {
    start(async () => {
      const res = await markNotificationReadAction(id);
      if (res.ok) router.refresh();
      else toast.error(res.error);
    });
  };

  const onMarkAll = () => {
    start(async () => {
      const res = await markAllNotificationsReadAction();
      if (res.ok) {
        toast.success("All notifications marked as read.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 rounded-full border border-line bg-paper p-1 shadow-card">
          <Link
            href={basePath}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
              !unreadOnly ? "bg-forest-800 text-white" : "text-ink-soft hover:text-forest-900",
            )}
          >
            All
          </Link>
          <Link
            href={`${basePath}?unread=1`}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
              unreadOnly ? "bg-forest-800 text-white" : "text-ink-soft hover:text-forest-900",
            )}
          >
            Unread ({unreadCount})
          </Link>
        </div>

        {unreadCount > 0 && (
          <Button variant="outline" size="sm" className="rounded-full" loading={pending} onClick={onMarkAll}>
            <CheckCheck /> Mark all read
          </Button>
        )}
      </div>

      <Card className="overflow-hidden">
        {items.length === 0 ? (
          <EmptyState icon={<Bell />} title={unreadOnly ? "No unread notifications" : "No notifications yet"}>
            {unreadOnly
              ? "You are all caught up."
              : "Updates on your requests and account activity will appear here."}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((n) => {
              const unread = !n.readAt;
              return (
                <li
                  key={n.id}
                  className={cn(
                    "flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-start sm:justify-between",
                    unread && "bg-forest-50/45",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "mt-2 size-2 shrink-0 rounded-full",
                        unread ? "bg-leaf-500" : "bg-line-strong",
                      )}
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{n.title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-ink-soft">{n.body}</p>
                      <p className="mt-1.5 text-xs text-ink-muted">{n.timeLabel}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 pl-5 sm:pl-0">
                    {n.href && (
                      <Button asChild size="sm" variant="outline" className="rounded-full">
                        <Link href={n.href} onClick={() => { if (unread) onMarkRead(n.id); }}>
                          Open <ExternalLink className="size-3.5" />
                        </Link>
                      </Button>
                    )}
                    {unread && (
                      <Button size="sm" variant="ghost" disabled={pending} onClick={() => onMarkRead(n.id)}>
                        Mark read
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
