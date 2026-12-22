import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { getCustomerDetail } from "@/lib/services/customers";
import { formatDate, formatDateTime } from "@/lib/dates";
import { formatInr } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { DefinitionGrid, PageHeader } from "@/components/ui/states";
import { UserActiveToggle } from "@/components/admin/user-toggle";

export const metadata: Metadata = { title: "Customer Details" };
export const dynamic = "force-dynamic";

export default async function AdminCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const detail = await getCustomerDetail(id);
  if (!detail) notFound();

  const { user, requests } = detail;
  const p = user.customerProfile;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title={p?.businessName || user.name}
        description={
          <span className="inline-flex items-center gap-2">
            <Badge tone={user.isActive ? "success" : "neutral"}>{user.isActive ? "Active" : "Inactive"}</Badge>
            <span>{user.email}</span>
          </span>
        }
        actions={
          <div className="flex items-center gap-2">
            <UserActiveToggle userId={user.id} isActive={user.isActive} />
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <Link href="/admin/customers"><ArrowLeft /> Back</Link>
            </Button>
          </div>
        }
      />

      <Card>
        <CardHeader><CardTitle>Business profile</CardTitle></CardHeader>
        <CardBody>
          <DefinitionGrid
            items={[
              { label: "Contact name", value: user.name },
              { label: "E-mail", value: user.email },
              { label: "Phone", value: p?.phone },
              { label: "Business type", value: p?.businessType },
              { label: "GSTIN", value: p?.gstin },
              { label: "Address", value: p ? `${p.address}, ${p.city}, ${p.state} — ${p.pincode}` : "—" },
              { label: "Registered", value: formatDateTime(user.createdAt) },
              { label: "Last sign-in", value: formatDateTime(user.lastLoginAt) },
            ]}
          />
        </CardBody>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader><CardTitle>Submitted requests ({requests.length})</CardTitle></CardHeader>
        {requests.length === 0 ? (
          <CardBody><p className="text-sm text-ink-muted">No submitted requests from this customer yet.</p></CardBody>
        ) : (
          <ul className="divide-y divide-line">
            {requests.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/admin/requests/${r.id}`}
                  className="flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-forest-50/40 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-forest-800">{r.reference}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 font-medium text-ink">{r.productName} · {r.quantity} {r.unit}</p>
                    <p className="text-xs text-ink-muted">Buyer: {r.buyerName} · {formatDate(r.submittedAt ?? r.createdAt)}</p>
                  </div>
                  <span className="font-semibold text-forest-900 tabular">{formatInr(r.totalPaise)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
