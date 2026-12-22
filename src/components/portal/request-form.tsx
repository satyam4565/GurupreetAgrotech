"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import {
  CheckCircle2, FileText, Loader2, Paperclip, Save, Send, Trash2, Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea, aria } from "@/components/ui/fields";
import { Alert } from "@/components/ui/states";
import { Badge } from "@/components/ui/badge";
import {
  deleteDraftAction, removeAttachmentAction, saveDraftAction, submitRequestAction,
} from "@/actions/requests";
import { computeTotals, formatInr, formatTaxRate, GST_RATES_BP, parseRupeesToPaise } from "@/lib/money";
import { attachmentKindLabel, PRIMARY_DOCUMENT_KINDS } from "@/lib/status";
import { UNIT_OPTIONS } from "@/lib/config/company";

export type PickerProduct = {
  id: string;
  sku: string;
  name: string;
  category: string;
  units: string[];
  variants: { id: string; name: string }[];
};

export type AttachmentItem = {
  id: string;
  kind: "BILL" | "INVOICE" | "QUOTATION" | "SUPPORTING";
  name: string;
  size: number;
};

export type RequestFormValues = {
  productId: string;
  variantId: string;
  batchNumber: string;
  quantity: string;
  unit: string;
  unitPrice: string;
  taxRate: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  saleLocation: string;
  expectedSaleDate: string;
  remarks: string;
  billNumber: string;
  billDate: string;
};

const EMPTY_VALUES: RequestFormValues = {
  productId: "",
  variantId: "",
  batchNumber: "",
  quantity: "1",
  unit: "kg",
  unitPrice: "",
  taxRate: "0",
  buyerName: "",
  buyerPhone: "",
  buyerEmail: "",
  saleLocation: "",
  expectedSaleDate: "",
  remarks: "",
  billNumber: "",
  billDate: "",
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function RequestForm({
  products,
  initialId,
  initialStatus,
  initialValues,
  initialAttachments = [],
  requirePrimaryBill,
  defaultProductId,
  todayStr,
}: {
  products: PickerProduct[];
  initialId?: string;
  initialStatus?: "DRAFT" | "ADDITIONAL_INFORMATION_REQUIRED";
  initialValues?: Partial<RequestFormValues>;
  initialAttachments?: AttachmentItem[];
  requirePrimaryBill: boolean;
  defaultProductId?: string;
  todayStr: string;
}) {
  const router = useRouter();
  const [requestId, setRequestId] = useState<string | undefined>(initialId);
  const [values, setValues] = useState<RequestFormValues>(() => {
    const startProduct = defaultProductId || initialValues?.productId || products[0]?.id || "";
    const prod = products.find((p) => p.id === startProduct);
    return {
      ...EMPTY_VALUES,
      expectedSaleDate: todayStr,
      ...initialValues,
      productId: startProduct,
      unit: initialValues?.unit || prod?.units[0] || "kg",
    };
  });
  const [attachments, setAttachments] = useState<AttachmentItem[]>(initialAttachments);
  const [docKind, setDocKind] = useState<"BILL" | "INVOICE" | "QUOTATION" | "SUPPORTING">("BILL");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === values.productId),
    [products, values.productId],
  );

  const unitChoices = selectedProduct?.units.length ? selectedProduct.units : [...UNIT_OPTIONS];

  const liveTotals = useMemo(() => {
    const qty = Number(values.quantity);
    const price = parseRupeesToPaise(values.unitPrice);
    const tax = Number(values.taxRate);
    if (!Number.isInteger(qty) || qty < 1 || price === null || price <= 0n || !Number.isFinite(tax)) {
      return null;
    }
    return computeTotals(price, qty, tax);
  }, [values.quantity, values.unitPrice, values.taxRate]);

  const hasPrimaryDoc = attachments.some((a) =>
    (PRIMARY_DOCUMENT_KINDS as readonly string[]).includes(a.kind),
  );

  const set = (key: keyof RequestFormValues, val: string) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const onProductChange = (nextId: string) => {
    const prod = products.find((p) => p.id === nextId);
    setValues((prev) => ({
      ...prev,
      productId: nextId,
      variantId: "",
      unit: prod?.units[0] ?? prev.unit,
    }));
  };

  async function ensureDraftSaved(): Promise<string | null> {
    setError(null);
    setFieldErrors({});
    const res = await saveDraftAction(values, requestId);
    if (!res.ok) {
      setError(res.error);
      if (res.fieldErrors) setFieldErrors(res.fieldErrors);
      return null;
    }
    setRequestId(res.data.id);
    return res.data.id;
  }

  const onSaveDraft = () => {
    start(async () => {
      const id = await ensureDraftSaved();
      if (id) {
        toast.success("Draft saved.");
        if (!initialId) router.replace(`/portal/requests/${id}`);
        else router.refresh();
      }
    });
  };

  const onUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      let id = requestId;
      if (!id) {
        id = (await ensureDraftSaved()) ?? undefined;
        if (!id) return;
      }
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", docKind);
      const res = await fetch(`/api/requests/${id}/attachments`, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Upload failed.");
        return;
      }
      setAttachments((prev) => [...prev, data.attachment]);
      toast.success(`Uploaded ${data.attachment.name}`);
      if (!initialId) router.replace(`/portal/requests/${id}`);
    } catch {
      setError("Could not upload file. Please try again.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onRemoveAttachment = (attId: string) => {
    start(async () => {
      const res = await removeAttachmentAction(attId);
      if (res.ok) {
        setAttachments((prev) => prev.filter((a) => a.id !== attId));
        toast.success("Document removed.");
      } else {
        toast.error(res.error);
      }
    });
  };

  const onSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmed) {
      setError("Please confirm that the sale details and attached documents are accurate.");
      return;
    }
    start(async () => {
      const id = await ensureDraftSaved();
      if (!id) return;
      const res = await submitRequestAction(id, confirmed);
      if (!res.ok) {
        setError(res.error);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }
      toast.success(
        res.data.resubmitted
          ? `Request ${res.data.reference} resubmitted for review.`
          : `Request ${res.data.reference} submitted for review.`,
      );
      router.push(`/portal/requests/${id}`);
      router.refresh();
    });
  };

  const onDeleteDraft = () => {
    if (!requestId) return;
    if (!window.confirm("Delete this draft and all its uploaded documents?")) return;
    start(async () => {
      const res = await deleteDraftAction(requestId);
      if (res.ok) {
        toast.success("Draft deleted.");
        router.push("/portal/requests");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const isResubmit = initialStatus === "ADDITIONAL_INFORMATION_REQUIRED";

  return (
    <form onSubmit={onSubmitRequest} className="space-y-6" noValidate>
      {error && <Alert tone="danger">{error}</Alert>}

      {/* 1. Product & pricing */}
      <Card>
        <CardHeader>
          <CardTitle>1. Product and proposed price</CardTitle>
          <CardDescription>Choose an official catalogue product, quantity, and proposed selling price.</CardDescription>
        </CardHeader>
        <CardBody className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Product" htmlFor="productId" error={fieldErrors.productId} required>
              <Select
                {...aria("productId", fieldErrors.productId)}
                value={values.productId}
                onChange={(e) => onProductChange(e.target.value)}
              >
                <option value="">Select a product</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) — {p.category}
                  </option>
                ))}
              </Select>
            </Field>

            {selectedProduct && selectedProduct.variants.length > 0 ? (
              <Field label="Variant / pack size" htmlFor="variantId" error={fieldErrors.variantId}>
                <Select
                  {...aria("variantId", fieldErrors.variantId)}
                  value={values.variantId}
                  onChange={(e) => set("variantId", e.target.value)}
                >
                  <option value="">Standard / none</option>
                  {selectedProduct.variants.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </Select>
              </Field>
            ) : (
              <Field label="Batch / serial number (optional)" htmlFor="batchNumber" error={fieldErrors.batchNumber}>
                <Input
                  {...aria("batchNumber", fieldErrors.batchNumber)}
                  value={values.batchNumber}
                  onChange={(e) => set("batchNumber", e.target.value)}
                  placeholder="e.g. BATCH-2026-04"
                />
              </Field>
            )}
          </div>

          {selectedProduct && selectedProduct.variants.length > 0 && (
            <Field label="Batch / serial number (optional)" htmlFor="batchNumber" error={fieldErrors.batchNumber}>
              <Input
                {...aria("batchNumber", fieldErrors.batchNumber)}
                value={values.batchNumber}
                onChange={(e) => set("batchNumber", e.target.value)}
                placeholder="e.g. BATCH-2026-04"
              />
            </Field>
          )}

          <div className="grid gap-5 sm:grid-cols-4">
            <Field label="Quantity" htmlFor="quantity" error={fieldErrors.quantity} required>
              <Input
                {...aria("quantity", fieldErrors.quantity)}
                type="number"
                min={1}
                step={1}
                value={values.quantity}
                onChange={(e) => set("quantity", e.target.value)}
              />
            </Field>

            <Field label="Unit" htmlFor="unit" error={fieldErrors.unit} required>
              <Select
                {...aria("unit", fieldErrors.unit)}
                value={values.unit}
                onChange={(e) => set("unit", e.target.value)}
              >
                {unitChoices.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </Select>
            </Field>

            <Field label="Unit price (₹)" htmlFor="unitPrice" error={fieldErrors.unitPrice} required>
              <Input
                {...aria("unitPrice", fieldErrors.unitPrice)}
                inputMode="decimal"
                placeholder="e.g. 1250.00"
                value={values.unitPrice}
                onChange={(e) => set("unitPrice", e.target.value)}
              />
            </Field>

            <Field label="GST rate" htmlFor="taxRate" error={fieldErrors.taxRate} required>
              <Select
                {...aria("taxRate", fieldErrors.taxRate)}
                value={values.taxRate}
                onChange={(e) => set("taxRate", e.target.value)}
              >
                {GST_RATES_BP.map((bp) => (
                  <option key={bp} value={String(bp)}>{formatTaxRate(bp)}</option>
                ))}
              </Select>
            </Field>
          </div>

          {liveTotals && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-forest-100 bg-forest-50/70 px-4 py-3 text-sm">
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-ink-soft">
                <span>Subtotal: <strong className="text-ink tabular">{formatInr(liveTotals.subtotalPaise)}</strong></span>
                <span>GST: <strong className="text-ink tabular">{formatInr(liveTotals.taxPaise)}</strong></span>
              </div>
              <span className="text-base font-semibold text-forest-900 tabular">
                Total: {formatInr(liveTotals.totalPaise)}
              </span>
            </div>
          )}
        </CardBody>
      </Card>

      {/* 2. Buyer & sale details */}
      <Card>
        <CardHeader>
          <CardTitle>2. Buyer and sale details</CardTitle>
          <CardDescription>Who you are selling to, where, and when.</CardDescription>
        </CardHeader>
        <CardBody className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Buyer name" htmlFor="buyerName" error={fieldErrors.buyerName} required>
              <Input
                {...aria("buyerName", fieldErrors.buyerName)}
                placeholder="Buyer or farm / business name"
                value={values.buyerName}
                onChange={(e) => set("buyerName", e.target.value)}
              />
            </Field>
            <Field label="Sale location" htmlFor="saleLocation" error={fieldErrors.saleLocation} required>
              <Input
                {...aria("saleLocation", fieldErrors.saleLocation)}
                placeholder="City / town and state"
                value={values.saleLocation}
                onChange={(e) => set("saleLocation", e.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Expected sale date" htmlFor="expectedSaleDate" error={fieldErrors.expectedSaleDate} required>
              <Input
                {...aria("expectedSaleDate", fieldErrors.expectedSaleDate)}
                type="date"
                value={values.expectedSaleDate}
                onChange={(e) => set("expectedSaleDate", e.target.value)}
              />
            </Field>
            <Field label="Buyer phone (optional)" htmlFor="buyerPhone" error={fieldErrors.buyerPhone}>
              <Input
                {...aria("buyerPhone", fieldErrors.buyerPhone)}
                type="tel"
                placeholder="10-digit mobile"
                value={values.buyerPhone}
                onChange={(e) => set("buyerPhone", e.target.value)}
              />
            </Field>
            <Field label="Buyer e-mail (optional)" htmlFor="buyerEmail" error={fieldErrors.buyerEmail}>
              <Input
                {...aria("buyerEmail", fieldErrors.buyerEmail)}
                type="email"
                placeholder="buyer@example.com"
                value={values.buyerEmail}
                onChange={(e) => set("buyerEmail", e.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Bill / quotation number (optional)" htmlFor="billNumber" error={fieldErrors.billNumber}>
              <Input
                {...aria("billNumber", fieldErrors.billNumber)}
                placeholder="e.g. INV-2026-102"
                value={values.billNumber}
                onChange={(e) => set("billNumber", e.target.value)}
              />
            </Field>
            <Field label="Bill / quotation date (optional)" htmlFor="billDate" error={fieldErrors.billDate}>
              <Input
                {...aria("billDate", fieldErrors.billDate)}
                type="date"
                value={values.billDate}
                onChange={(e) => set("billDate", e.target.value)}
              />
            </Field>
          </div>

          <Field label="Remarks (optional)" htmlFor="remarks" error={fieldErrors.remarks}>
            <Textarea
              {...aria("remarks", fieldErrors.remarks)}
              rows={3}
              placeholder="Any additional notes for the company reviewer..."
              value={values.remarks}
              onChange={(e) => set("remarks", e.target.value)}
            />
          </Field>
        </CardBody>
      </Card>

      {/* 3. Supporting bill / documents */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>3. Supporting bill or quotation</CardTitle>
              <CardDescription>
                Upload a PDF, JPG or PNG (up to 4 MB per file).{" "}
                {requirePrimaryBill
                  ? "At least one Bill, Invoice or Quotation is required before submitting."
                  : "Attach any supporting bills or quotations."}
              </CardDescription>
            </div>
            {requirePrimaryBill && (
              <Badge tone={hasPrimaryDoc ? "success" : "warning"}>
                {hasPrimaryDoc ? "Primary document attached" : "Bill / quotation required"}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-dashed border-line-strong bg-cream/60 p-4 sm:flex-row sm:items-end">
            <div className="sm:w-52">
              <Field label="Document type" htmlFor="docKind">
                <Select
                  id="docKind"
                  value={docKind}
                  onChange={(e) => setDocKind(e.target.value as typeof docKind)}
                >
                  <option value="BILL">Bill</option>
                  <option value="INVOICE">Invoice</option>
                  <option value="QUOTATION">Quotation</option>
                  <option value="SUPPORTING">Supporting document</option>
                </Select>
              </Field>
            </div>
            <div className="flex-1">
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={onUploadFile}
                className="sr-only"
                id="request-file-upload"
                disabled={uploading}
              />
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                disabled={uploading || !values.productId}
                onClick={() => fileRef.current?.click()}
              >
                {uploading ? <Loader2 className="animate-spin" /> : <Upload />}
                {uploading ? "Uploading..." : "Choose file to upload"}
              </Button>
            </div>
          </div>

          {attachments.length > 0 && (
            <ul className="divide-y divide-line rounded-xl border border-line bg-paper">
              {attachments.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-forest-50 text-forest-700">
                      <FileText className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <a
                        href={`/api/attachments/${a.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="block truncate font-medium text-ink hover:text-forest-800 hover:underline"
                      >
                        {a.name}
                      </a>
                      <p className="text-xs text-ink-muted">
                        {attachmentKindLabel[a.kind]} · {formatBytes(a.size)}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => onRemoveAttachment(a.id)}
                    aria-label={`Remove ${a.name}`}
                  >
                    <Trash2 className="size-4 text-[#a63a2c]" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {/* 4. Confirmation & submit */}
      <Card>
        <CardBody className="space-y-5">
          <label className="flex cursor-pointer items-start gap-3 text-sm text-ink-soft">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-1 size-4 rounded border-line-strong text-forest-800 focus:ring-forest-700"
            />
            <span>
              I confirm that the product, quantity, proposed price, buyer details and attached documents are accurate,
              and I understand that this sale is authorized only after approval by the company.
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button type="submit" size="lg" className="rounded-full px-7" loading={pending}>
                <Send /> {isResubmit ? "Resubmit for review" : "Submit for approval"}
              </Button>
              {!isResubmit && (
                <Button type="button" variant="outline" size="lg" className="rounded-full" disabled={pending} onClick={onSaveDraft}>
                  <Save /> Save draft
                </Button>
              )}
            </div>

            {requestId && !isResubmit && (
              <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={onDeleteDraft} className="text-[#a63a2c] hover:bg-bad-bg hover:text-[#8f2a1f]">
                <Trash2 /> Delete draft
              </Button>
            )}
          </div>
        </CardBody>
      </Card>
    </form>
  );
}
