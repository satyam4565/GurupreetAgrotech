import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, ExternalLink, FileText, ShieldCheck } from "lucide-react";
import { requireCustomer } from "@/lib/auth/guards";
import { getCustomerRequest, requestToForm } from "@/lib/services/requests";
import { productPickerOptions } from "@/lib/services/products";
import { getSettings } from "@/lib/services/settings";
import { formatDate, formatDateTime, todayIst } from "@/lib/dates";
import { formatInr, formatTaxRate } from "@/lib/money";
import { attachmentKindLabel, requestStatusMeta } from "@/lib/status";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Alert, DefinitionGrid, PageHeader } from "@/components/ui/states";
import { RequestForm } from "@/components/portal/request-form";

export const metadata: Metadata = { title: "Authorization Request" };
export const dynamic = "force-dynamic";

export default async function PortalRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCustomer();
  const { id } = await params;
  const req = await getCustomerRequest(user.id, id);
  if (!req) notFound();

  const meta = requestStatusMeta[req.status];

  if (req.status === "DRAFT" || req.status === "ADDITIONAL_INFORMATION_REQUIRED") {
    const [products, settings] = await Promise.all([productPickerOptions(), getSettings()]);
    const initialValues = requestToForm(req);
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <PageHeader
          title={`Request ${req.reference}`}
          description={
            <span className="inline-flex items-center gap-2">
              <StatusBadge status={req.status} />
              <span>{meta.hint}</span>
            </span>
          }
          actions={
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <Link href="/portal/requests"><ArrowLeft /> Back to requests</Link>
            </Button>
          }
        />

        {req.status === "ADDITIONAL_INFORMATION_REQUIRED" && req.adminMessage && (
          <Alert tone="warning" title="Additional information requested by the company">
            {req.adminMessage}
          </Alert>
        )}

        <RequestForm
          products={products}
          initialId={req.id}
          initialStatus={req.status}
          initialValues={initialValues}
          initialAttachments={req.attachments.map((a) => ({
            id: a.id,
            kind: a.kind,
            name: a.originalName,
            size: a.sizeBytes,
          }))}
          requirePrimaryBill={settings.requirePrimaryBill}
          todayStr={todayIst()}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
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
              <>
                <Button asChild className="rounded-full">
                  <a href={`/api/requests/${req.id}/certificate`} target="_blank" rel="noreferrer">
                    <Download /> Download Certificate PDF
                  </a>
                </Button>
                {req.authorizationNumber && (
                  <Button asChild variant="outline" className="rounded-full">
                    <Link href={`/verify?number=${encodeURIComponent(req.authorizationNumber)}`}>
                      <ShieldCheck /> Public Verify <ExternalLink className="size-3.5" />
                    </Link>
                  </Button>
                )}
              </>
            )}
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <Link href="/portal/requests"><ArrowLeft /> Back</Link>
            </Button>
          </div>
        }
      />

      {req.status === "APPROVED" && (
        <Alert tone="success" title={`Sale Authorized — ${req.authorizationNumber}`}>
          Approved on {formatDateTime(req.decidedAt)}
          {req.authorizationValidUntil ? ` · Valid until ${formatDate(req.authorizationValidUntil)}` : ""}.
          {req.decisionComment && <p className="mt-1">Reviewer comment: {req.decisionComment}</p>}
        </Alert>
      )}

      {req.status === "REJECTED" && (
        <Alert tone="danger" title="Request Rejected">
          {req.decisionComment || "This sale authorization request was not approved."}
        </Alert>
      )}

      <Card>
        <CardHeader><CardTitle>Sale details</CardTitle></CardHeader>
        <CardBody>
          <DefinitionGrid
            items={[
              { label: "Product", value: `${req.productName} (${req.productSku})` },
              { label: "Variant", value: req.variantName },
              { label: "Batch / Serial", value: req.batchNumber },
              { label: "Quantity", value: `${req.quantity} ${req.unit}` },
              { label: "Unit price", value: formatInr(req.unitPricePaise) },
              { label: "Subtotal", value: formatInr(req.subtotalPaise) },
              { label: "GST", value: `${formatTaxRate(req.taxRateBp)} (${formatInr(req.taxPaise)})` },
              { label: "Total value", value: <strong className="text-forest-900">{formatInr(req.totalPaise)}</strong> },
              { label: "Buyer name", value: req.buyerName },
              { label: "Sale location", value: req.saleLocation },
              { label: "Expected sale date", value: formatDate(req.expectedSaleDate) },
              { label: "Buyer phone / e-mail", value: [req.buyerPhone, req.buyerEmail].filter(Boolean).join(" · ") || "—" },
              { label: "Bill / quotation no.", value: req.billNumber },
              { label: "Bill date", value: formatDate(req.billDate) },
              { label: "Remarks", value: req.remarks },
              { label: "Submitted", value: formatDateTime(req.submittedAt) },
            ]}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>Attached documents ({req.attachments.length})</CardTitle></CardHeader>
        <CardBody>
          {req.attachments.length === 0 ? (
            <p className="text-sm text-ink-muted">No documents attached.</p>
          ) : (
            <ul className="divide-y divide-line">
              {req.attachments.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 text-sm">
                  <div className="flex min-w-0 items-center gap-3">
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
