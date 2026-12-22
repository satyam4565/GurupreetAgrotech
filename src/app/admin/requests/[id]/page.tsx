import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, ExternalLink, FileText } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { getAdminRequest } from "@/lib/services/requests";
import { formatDate, formatDateTime } from "@/lib/dates";
import { formatInr, formatTaxRate } from "@/lib/money";
import { attachmentKindLabel, requestStatusMeta } from "@/lib/status";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Alert, DefinitionGrid, PageHeader } from "@/components/ui/states";
import { DecisionPanel } from "@/components/admin/decision-panel";

export const metadata: Metadata = { title: "Review Authorization Request" };
export const dynamic = "force-dynamic";

export default async function AdminRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const req = await getAdminRequest(id);
  if (!req) notFound();

  const meta = requestStatusMeta[req.status];
  const prof = req.customer.customerProfile;
  const canDecide = req.status === "PENDING_REVIEW";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title={`Request ${req.reference}`}
        description={
          <span className="inline-flex items-center gap-2">
            <StatusBadge status={req.status} />
            <span>{meta.hint}</span>
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {req.status === "APPROVED" && (
              <Button asChild size="sm" className="rounded-full">
                <a href={`/api/requests/${req.id}/certificate`} target="_blank" rel="noreferrer">
                  <Download /> Certificate PDF
                </a>
              </Button>
            )}
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <Link href="/admin/requests"><ArrowLeft /> Back to requests</Link>
            </Button>
          </div>
        }
      />

      {canDecide && <DecisionPanel requestId={req.id} />}

      {req.status === "APPROVED" && (
        <Alert tone="success" title={`Approved — ${req.authorizationNumber}`}>
          Decided by {req.decidedBy?.name || "Admin"} on {formatDateTime(req.decidedAt)}
          {req.authorizationValidUntil ? ` · Valid until ${formatDate(req.authorizationValidUntil)}` : ""}.
          {req.decisionComment && <p className="mt-1">Comment: {req.decisionComment}</p>}
        </Alert>
      )}

      {req.status === "REJECTED" && (
        <Alert tone="danger" title="Rejected">
          Decided by {req.decidedBy?.name || "Admin"} on {formatDateTime(req.decidedAt)}.
          {req.decisionComment && <p className="mt-1">Reason: {req.decisionComment}</p>}
        </Alert>
      )}

      {req.status === "ADDITIONAL_INFORMATION_REQUIRED" && req.adminMessage && (
        <Alert tone="warning" title="Waiting for customer response">
          {req.adminMessage}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader><CardTitle>Proposed sale details</CardTitle></CardHeader>
          <CardBody>
            <DefinitionGrid
              items={[
                { label: "Product", value: `${req.productName} (${req.productSku})` },
                { label: "Variant", value: req.variantName },
                { label: "Batch / serial", value: req.batchNumber },
                { label: "Quantity", value: `${req.quantity} ${req.unit}` },
                { label: "Unit price", value: formatInr(req.unitPricePaise) },
                { label: "Subtotal", value: formatInr(req.subtotalPaise) },
                { label: "GST", value: `${formatTaxRate(req.taxRateBp)} (${formatInr(req.taxPaise)})` },
                { label: "Total value", value: <strong className="text-forest-900">{formatInr(req.totalPaise)}</strong> },
                { label: "Buyer name", value: req.buyerName },
                { label: "Sale location", value: req.saleLocation },
                { label: "Expected sale date", value: formatDate(req.expectedSaleDate) },
                { label: "Buyer contact", value: [req.buyerPhone, req.buyerEmail].filter(Boolean).join(" · ") || "—" },
                { label: "Bill / quotation no.", value: req.billNumber },
                { label: "Bill date", value: formatDate(req.billDate) },
                { label: "Remarks", value: req.remarks },
                { label: "Submitted", value: formatDateTime(req.submittedAt) },
              ]}
            />
          </CardBody>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Dealer / Customer</CardTitle>
              <Button asChild size="sm" variant="ghost">
                <Link href={`/admin/customers/${req.customerId}`}>Profile <ExternalLink className="size-3.5" /></Link>
              </Button>
            </CardHeader>
            <CardBody>
              <DefinitionGrid
                className="sm:grid-cols-1"
                items={[
                  { label: "Name", value: req.customer.name },
                  { label: "E-mail", value: req.customer.email },
                  { label: "Business", value: prof ? `${prof.businessName} (${prof.businessType})` : "—" },
                  { label: "Phone", value: prof?.phone },
                  { label: "GSTIN", value: prof?.gstin },
                  { label: "Location", value: prof ? `${prof.city}, ${prof.state} — ${prof.pincode}` : "—" },
                ]}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle>Uploaded documents ({req.attachments.length})</CardTitle></CardHeader>
            <CardBody>
              {req.attachments.length === 0 ? (
                <p className="text-sm text-ink-muted">No documents attached.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {req.attachments.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 text-sm">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileText className="size-4 shrink-0 text-forest-700" aria-hidden />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">{a.originalName}</p>
                          <p className="text-xs text-ink-muted">{attachmentKindLabel[a.kind]} · {(a.sizeBytes / 1024).toFixed(1)} KB</p>
                        </div>
                      </div>
                      <Button asChild size="sm" variant="outline" className="rounded-full">
                        <a href={`/api/attachments/${a.id}`} target="_blank" rel="noreferrer">Open</a>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Status history</CardTitle></CardHeader>
        <CardBody>
          <ol className="space-y-4">
            {req.history.map((h) => (
              <li key={h.id} className="flex flex-col gap-1 border-l-2 border-forest-200 pl-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={h.toStatus} />
                  <span className="text-xs text-ink-muted">{formatDateTime(h.createdAt)}</span>
                  {h.actorName && <span className="text-xs text-ink-muted">by {h.actorName}</span>}
                </div>
                {h.comment && <p className="text-ink-soft">{h.comment}</p>}
              </li>
            ))}
          </ol>
        </CardBody>
      </Card>
    </div>
  );
}
