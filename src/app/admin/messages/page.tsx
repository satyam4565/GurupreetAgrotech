import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { listContactMessages } from "@/lib/services/careers";
import { clampPage } from "@/lib/services/query";
import { formatDateTime } from "@/lib/dates";
import { contactStatusMeta } from "@/lib/status";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { ContactStatusControl } from "@/components/admin/inbox-controls";
import type { ContactStatus } from "@/generated/prisma/enums";

export const metadata: Metadata = { title: "Contact Messages" };
export const dynamic = "force-dynamic";

const STATUSES: ContactStatus[] = ["NEW", "READ", "RESOLVED"];

export default async function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as ContactStatus)
    ? (sp.status as ContactStatus)
    : undefined;
  const page = clampPage(sp.page);

  const res = await listContactMessages({ status, page, pageSize: 15 });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contact Messages"
        description="Enquiries submitted through the public Contact page."
      />

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/admin/messages"
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
            !status ? "bg-forest-800 text-white" : "border border-line bg-paper text-ink-soft hover:bg-forest-50"
          }`}
        >
          All
        </Link>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/messages?status=${s}`}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              status === s ? "bg-forest-800 text-white" : "border border-line bg-paper text-ink-soft hover:bg-forest-50"
            }`}
          >
            {contactStatusMeta[s].label}
          </Link>
        ))}
      </div>

      <Card className="overflow-hidden">
        {res.items.length === 0 ? (
          <EmptyState icon={<Mail />} title="No contact messages">
            Messages sent via the Contact form will appear here.
          </EmptyState>
        ) : (
          <>
            <ul className="divide-y divide-line">
              {res.items.map((m) => (
                <li key={m.id} className="space-y-3 px-5 py-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-semibold text-ink">{m.subject}</p>
                      <p className="text-xs text-ink-muted">
                        From {m.name} ({m.email}{m.phone ? ` · ${m.phone}` : ""}) · {formatDateTime(m.createdAt)}
                      </p>
                    </div>
                    <ContactStatusControl id={m.id} status={m.status} />
                  </div>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">{m.message}</p>
                </li>
              ))}
            </ul>
            <Pagination
              page={res.page}
              pageCount={res.pageCount}
              total={res.total}
              pageSize={res.pageSize}
              basePath="/admin/messages"
              params={{ status }}
            />
          </>
        )}
      </Card>
    </div>
  );
}
