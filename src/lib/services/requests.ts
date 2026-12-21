import { db, type Tx } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import type { AttachmentKind, RequestStatus } from "@/generated/prisma/enums";
import { ServiceError } from "@/lib/auth/guards";
import { computeTotals, paiseToRupeeString, parseRupeesToPaise } from "@/lib/money";
import { parseIstDate, toIstDateString, todayIst } from "@/lib/dates";
import { cleanText } from "@/lib/utils";
import {
  draftSchema,
  normalizePhone,
  saleDetailsSchema,
  type DraftInput,
} from "@/lib/validation/schemas";
import { writeAudit } from "@/lib/services/audit";
import { nextAuthorizationNumber, nextRequestReference } from "@/lib/services/sequence";
import { notifyAdmins, notifyUser } from "@/lib/services/notifications";
import { getSettings } from "@/lib/services/settings";
import { like, paged, type Paged } from "@/lib/services/query";
import { canTransition, isCustomerEditable } from "@/lib/workflow";
import { sendEmails, type OutgoingEmail } from "@/lib/email";
import { PRIMARY_DOCUMENT_KINDS, requestStatusMeta } from "@/lib/status";
import { deleteStored, storeFile, type ValidatedUpload } from "@/lib/storage/files";

export const MAX_ATTACHMENTS = 10;

type Actor = { id: string; name: string; ip?: string | null };

// ───────────────────────── helpers ─────────────────────────

const productUnits = (units: string) =>
  units
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);

type ProductForSale = { id: string; sku: string; name: string; units: string; status: string };

/** Turns validated draft input into the database columns of a request. */
async function buildSaleData(
  tx: Tx,
  input: DraftInput,
  product: ProductForSale,
): Promise<{
  data: Omit<
    Prisma.SaleAuthorizationRequestUncheckedCreateInput,
    "reference" | "customerId" | "status"
  >;
  variantName: string | null;
}> {
  const allowed = productUnits(product.units);
  const unit = input.unit || allowed[0] || "kg";
  if (!allowed.includes(unit)) {
    throw new ServiceError(`"${unit}" is not an available unit for this product.`);
  }

  let variantId: string | null = null;
  let variantName: string | null = null;
  if (input.variantId) {
    const variant = await tx.productVariant.findFirst({
      where: { id: input.variantId, productId: product.id, isActive: true },
    });
    if (!variant) throw new ServiceError("The selected product variant is not available.");
    variantId = variant.id;
    variantName = variant.name;
  }

  const quantity = input.quantity ? Number(input.quantity) : 0;
  const unitPricePaise = input.unitPrice ? (parseRupeesToPaise(input.unitPrice) ?? 0n) : 0n;
  const taxRateBp = input.taxRate ? Number(input.taxRate) : 0;
  const totals = computeTotals(unitPricePaise, quantity, taxRateBp);

  return {
    variantName,
    data: {
      productId: product.id,
      variantId,
      productSku: product.sku,
      productName: product.name,
      variantName,
      batchNumber: cleanText(input.batchNumber ?? "") || null,
      quantity,
      unit,
      unitPricePaise,
      subtotalPaise: totals.subtotalPaise,
      taxRateBp,
      taxPaise: totals.taxPaise,
      totalPaise: totals.totalPaise,
      buyerName: cleanText(input.buyerName ?? ""),
      buyerPhone: input.buyerPhone ? normalizePhone(input.buyerPhone) : null,
      buyerEmail: input.buyerEmail ? input.buyerEmail.toLowerCase() : null,
      saleLocation: cleanText(input.saleLocation ?? ""),
      expectedSaleDate: (input.expectedSaleDate && parseIstDate(input.expectedSaleDate)) || parseIstDate(todayIst())!,
      remarks: cleanText(input.remarks ?? "", { multiline: true }) || null,
      billNumber: cleanText(input.billNumber ?? "") || null,
      billDate: input.billDate ? parseIstDate(input.billDate) : null,
    },
  };
}

type RequestRow = Prisma.SaleAuthorizationRequestGetPayload<object>;

/** Stored request → the string-valued form shape used by the Zod schemas. */
function toFormValues(r: RequestRow) {
  return {
    productId: r.productId,
    variantId: r.variantId ?? "",
    batchNumber: r.batchNumber ?? "",
    quantity: String(r.quantity),
    unit: r.unit,
    unitPrice: paiseToRupeeString(r.unitPricePaise),
    taxRate: String(r.taxRateBp),
    buyerName: r.buyerName,
    buyerPhone: r.buyerPhone ?? "",
    buyerEmail: r.buyerEmail ?? "",
    saleLocation: r.saleLocation,
    expectedSaleDate: toIstDateString(r.expectedSaleDate),
    remarks: r.remarks ?? "",
    billNumber: r.billNumber ?? "",
    billDate: r.billDate ? toIstDateString(r.billDate) : "",
  };
}

export function requestToForm(r: RequestRow) {
  return toFormValues(r);
}

// ───────────────────────── customer: draft / edit ─────────────────────────

/**
 * Creates a new draft (no requestId) or updates an editable request.
 * Drafts may be incomplete. Updates are conditional on the status and version
 * read in the same transaction, so an approved/rejected/pending request can
 * never be changed through this function — not even by a racing request.
 */
export async function saveDraft(
  customer: Actor,
  rawInput: unknown,
  requestId?: string,
): Promise<{ id: string; reference: string }> {
  const input = draftSchema.parse(rawInput);

  return db.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: input.productId } });
    if (!product || product.status !== "ACTIVE") {
      throw new ServiceError("That product is not available for authorization requests.", "NOT_FOUND");
    }

    if (!requestId) {
      const { data } = await buildSaleData(tx, input, product);
      const reference = await nextRequestReference(tx);
      const created = await tx.saleAuthorizationRequest.create({
        data: { ...data, reference, customerId: customer.id, status: "DRAFT" },
      });
      await tx.requestStatusHistory.create({
        data: {
          requestId: created.id,
          fromStatus: null,
          toStatus: "DRAFT",
          actorId: customer.id,
          actorRole: "CUSTOMER",
          actorName: customer.name,
          comment: "Draft created",
        },
      });
      await writeAudit(tx, {
        actorId: customer.id,
        action: "request.create",
        entityType: "SaleAuthorizationRequest",
        entityId: created.id,
        metadata: { reference },
        ip: customer.ip,
      });
      return { id: created.id, reference };
    }

    const existing = await tx.saleAuthorizationRequest.findFirst({
      where: { id: requestId, customerId: customer.id },
    });
    if (!existing) throw new ServiceError("Request not found.", "NOT_FOUND");
    if (!isCustomerEditable(existing.status)) {
      throw new ServiceError(
        "This request can no longer be edited. Submit a new request if details have changed.",
        "INVALID_STATE",
      );
    }
    if (existing.status === "ADDITIONAL_INFORMATION_REQUIRED" && input.productId !== existing.productId) {
      throw new ServiceError("The product cannot be changed once a request has been submitted.", "INVALID_STATE");
    }

    const { data } = await buildSaleData(tx, input, product);
    const result = await tx.saleAuthorizationRequest.updateMany({
      where: { id: existing.id, customerId: customer.id, status: existing.status, version: existing.version },
      data: { ...data, version: { increment: 1 } },
    });
    if (result.count !== 1) {
      throw new ServiceError(
        "This request was changed by someone else. Please reload and try again.",
        "CONFLICT",
      );
    }
    await writeAudit(tx, {
      actorId: customer.id,
      action: "request.update",
      entityType: "SaleAuthorizationRequest",
      entityId: existing.id,
      metadata: { reference: existing.reference, status: existing.status },
      ip: customer.ip,
    });
    return { id: existing.id, reference: existing.reference };
  });
}

export async function deleteDraft(customer: Actor, requestId: string): Promise<void> {
  const keys: string[] = [];
  await db.$transaction(async (tx) => {
    const req = await tx.saleAuthorizationRequest.findFirst({
      where: { id: requestId, customerId: customer.id },
      include: { attachments: true },
    });
    if (!req) throw new ServiceError("Request not found.", "NOT_FOUND");
    if (req.status !== "DRAFT") {
      throw new ServiceError("Only drafts can be deleted.", "INVALID_STATE");
    }
    const res = await tx.saleAuthorizationRequest.deleteMany({
      where: { id: req.id, customerId: customer.id, status: "DRAFT" },
    });
    if (res.count !== 1) throw new ServiceError("Only drafts can be deleted.", "INVALID_STATE");
    keys.push(...req.attachments.map((a) => a.storageKey));
    await writeAudit(tx, {
      actorId: customer.id,
      action: "request.delete_draft",
      entityType: "SaleAuthorizationRequest",
      entityId: req.id,
      metadata: { reference: req.reference },
      ip: customer.ip,
    });
  });
  await Promise.all(keys.map(deleteStored));
}

// ───────────────────────── customer: attachments ─────────────────────────

export async function addAttachment(
  customer: Actor,
  requestId: string,
  kind: AttachmentKind,
  file: ValidatedUpload,
) {
  const req = await db.saleAuthorizationRequest.findFirst({
    where: { id: requestId, customerId: customer.id },
    include: { _count: { select: { attachments: true } } },
  });
  if (!req) throw new ServiceError("Request not found.", "NOT_FOUND");
  if (!isCustomerEditable(req.status)) {
    throw new ServiceError("Documents can no longer be added to this request.", "INVALID_STATE");
  }
  if (req._count.attachments >= MAX_ATTACHMENTS) {
    throw new ServiceError(`You can attach at most ${MAX_ATTACHMENTS} documents.`, "LIMIT");
  }

  const storageKey = await storeFile("attachments", file);
  try {
    // Re-check the status inside the write so a decision made while the file
    // was being stored cannot be followed by a stray attachment.
    return await db.$transaction(async (tx) => {
      const still = await tx.saleAuthorizationRequest.count({
        where: { id: req.id, customerId: customer.id, status: { in: ["DRAFT", "ADDITIONAL_INFORMATION_REQUIRED"] } },
      });
      if (!still) throw new ServiceError("Documents can no longer be added to this request.", "INVALID_STATE");
      const att = await tx.requestAttachment.create({
        data: {
          requestId: req.id,
          kind,
          originalName: file.originalName,
          storageKey,
          mimeType: file.mime,
          sizeBytes: file.size,
          sha256: file.sha256,
          uploadedById: customer.id,
        },
      });
      await writeAudit(tx, {
        actorId: customer.id,
        action: "attachment.add",
        entityType: "SaleAuthorizationRequest",
        entityId: req.id,
        metadata: { attachmentId: att.id, name: file.originalName, kind, sizeBytes: file.size },
        ip: customer.ip,
      });
      return att;
    });
  } catch (err) {
    await deleteStored(storageKey);
    throw err;
  }
}

/**
 * Removal rules: anything may be removed from a draft; once a reviewer has
 * asked for information, only documents added AFTER that request may be
 * removed, so the originally submitted evidence is preserved.
 */
export async function removeAttachment(customer: Actor, attachmentId: string): Promise<void> {
  let key: string | null = null;
  await db.$transaction(async (tx) => {
    const att = await tx.requestAttachment.findUnique({
      where: { id: attachmentId },
      include: { request: true },
    });
    if (!att || att.request.customerId !== customer.id) {
      throw new ServiceError("Document not found.", "NOT_FOUND");
    }
    const { request } = att;
    if (!isCustomerEditable(request.status)) {
      throw new ServiceError("Documents on a submitted request cannot be removed.", "INVALID_STATE");
    }
    if (
      request.status === "ADDITIONAL_INFORMATION_REQUIRED" &&
      request.infoRequestedAt &&
      att.createdAt <= request.infoRequestedAt
    ) {
      throw new ServiceError(
        "Documents that were part of the original submission cannot be removed. You can add more.",
        "INVALID_STATE",
      );
    }
    await tx.requestAttachment.delete({ where: { id: att.id } });
    key = att.storageKey;
    await writeAudit(tx, {
      actorId: customer.id,
      action: "attachment.remove",
      entityType: "SaleAuthorizationRequest",
      entityId: request.id,
      metadata: { attachmentId: att.id, name: att.originalName },
      ip: customer.ip,
    });
  });
  await deleteStored(key);
}

// ───────────────────────── customer: submit ─────────────────────────

/** Submits a draft, or resubmits a request in ADDITIONAL_INFORMATION_REQUIRED. */
export async function submitRequest(
  customer: Actor,
  requestId: string,
  confirmAccuracy: boolean,
): Promise<{ reference: string; resubmitted: boolean }> {
  if (!confirmAccuracy) {
    throw new ServiceError("Please confirm that the information you supplied is accurate.");
  }
  const settings = await getSettings();
  const emails: OutgoingEmail[] = [];

  const out = await db.$transaction(async (tx) => {
    const req = await tx.saleAuthorizationRequest.findFirst({
      where: { id: requestId, customerId: customer.id },
      include: { attachments: true, product: true, customer: { select: { name: true } } },
    });
    if (!req) throw new ServiceError("Request not found.", "NOT_FOUND");
    if (!canTransition(req.status, "PENDING_REVIEW", "CUSTOMER")) {
      throw new ServiceError("This request has already been submitted.", "INVALID_STATE");
    }
    if (req.product.status !== "ACTIVE") {
      throw new ServiceError("This product is no longer available for authorization requests.", "INVALID_STATE");
    }

    // Re-validate the stored data completely; never trust earlier checks.
    const check = saleDetailsSchema.safeParse(toFormValues(req));
    if (!check.success) {
      const first = check.error.issues[0];
      throw new ServiceError(
        `Please complete the request details (${first.path.join(".") || "details"}: ${first.message}).`,
      );
    }
    if (!productUnits(req.product.units).includes(req.unit)) {
      throw new ServiceError("The selected unit is no longer available for this product.");
    }
    if (
      settings.requirePrimaryBill &&
      !req.attachments.some((a) => (PRIMARY_DOCUMENT_KINDS as readonly string[]).includes(a.kind))
    ) {
      throw new ServiceError("Please upload a bill, invoice or quotation before submitting.");
    }

    // Totals are recomputed from the exact stored inputs, never trusted.
    const totals = computeTotals(req.unitPricePaise, req.quantity, req.taxRateBp);
    const now = new Date();
    const resubmitted = req.status === "ADDITIONAL_INFORMATION_REQUIRED";

    const upd = await tx.saleAuthorizationRequest.updateMany({
      where: { id: req.id, customerId: customer.id, status: req.status, version: req.version },
      data: {
        status: "PENDING_REVIEW",
        ...totals,
        confirmedAccuracy: true,
        submittedAt: req.submittedAt ?? now,
        lastResubmittedAt: resubmitted ? now : null,
        version: { increment: 1 },
      },
    });
    if (upd.count !== 1) {
      throw new ServiceError("This request was changed by someone else. Please reload and try again.", "CONFLICT");
    }

    await tx.requestStatusHistory.create({
      data: {
        requestId: req.id,
        fromStatus: req.status,
        toStatus: "PENDING_REVIEW",
        actorId: customer.id,
        actorRole: "CUSTOMER",
        actorName: customer.name,
        comment: resubmitted ? "Resubmitted with the requested information" : "Submitted for review",
      },
    });
    await writeAudit(tx, {
      actorId: customer.id,
      action: resubmitted ? "request.resubmit" : "request.submit",
      entityType: "SaleAuthorizationRequest",
      entityId: req.id,
      metadata: { reference: req.reference, totalPaise: totals.totalPaise.toString() },
      ip: customer.ip,
    });

    const mine = await notifyUser(tx, customer.id, {
      type: "REQUEST_SUBMITTED",
      title: resubmitted ? "Request resubmitted" : "Request submitted",
      body: `Your request ${req.reference} for ${req.productName} is now pending review.`,
      href: `/portal/requests/${req.id}`,
    });
    if (mine) emails.push(mine);
    emails.push(
      ...(await notifyAdmins(tx, {
        type: resubmitted ? "REQUEST_RESUBMITTED" : "NEW_REQUEST",
        title: resubmitted ? "Request resubmitted" : "New authorization request",
        body: `${req.customer.name} ${resubmitted ? "resubmitted" : "submitted"} ${req.reference} (${req.productName}).`,
        href: `/admin/requests/${req.id}`,
      })),
    );
    return { reference: req.reference, resubmitted };
  });

  sendEmails(emails);
  return out;
}

// ───────────────────────── admin: decisions ─────────────────────────

export type Decision =
  | { type: "APPROVE"; comment?: string }
  | { type: "REJECT"; reason: string }
  | { type: "REQUEST_INFO"; message: string };

/**
 * Records the Admin's decision atomically. The status change is a
 * conditional update (WHERE status = PENDING_REVIEW), so if two admins act on
 * the same request at once exactly one succeeds and the other gets a clear
 * conflict error — a request can never be both approved and rejected.
 */
export async function decideRequest(admin: Actor, requestId: string, decision: Decision) {
  const settings = await getSettings();
  const emails: OutgoingEmail[] = [];

  const result = await db.$transaction(async (tx) => {
    const req = await tx.saleAuthorizationRequest.findUnique({ where: { id: requestId } });
    if (!req) throw new ServiceError("Request not found.", "NOT_FOUND");

    const to: RequestStatus =
      decision.type === "APPROVE"
        ? "APPROVED"
        : decision.type === "REJECT"
          ? "REJECTED"
          : "ADDITIONAL_INFORMATION_REQUIRED";

    if (!canTransition(req.status, to, "ADMIN")) {
      throw new ServiceError(
        req.status === "PENDING_REVIEW"
          ? "That action is not allowed."
          : `This request is already ${requestStatusMeta[req.status].label.toLowerCase()} and cannot be decided again.`,
        "INVALID_STATE",
      );
    }

    const now = new Date();
    const base = { version: { increment: 1 }, adminMessage: null as string | null };
    let data: Prisma.SaleAuthorizationRequestUpdateManyMutationInput;
    let authorizationNumber: string | null = null;

    if (decision.type === "APPROVE") {
      authorizationNumber = await nextAuthorizationNumber(tx, now);
      const days = settings.certificateValidityDays;
      data = {
        ...base,
        status: "APPROVED",
        decidedAt: now,
        decisionComment: cleanText(decision.comment ?? "", { multiline: true }) || null,
        authorizationNumber,
        authorizationIssuedAt: now,
        authorizationValidUntil: days && days > 0 ? new Date(now.getTime() + days * 86_400_000) : null,
      };
    } else if (decision.type === "REJECT") {
      const reason = cleanText(decision.reason, { multiline: true });
      if (reason.length < 5) throw new ServiceError("A rejection reason is required.");
      data = { ...base, status: "REJECTED", decidedAt: now, decisionComment: reason };
    } else {
      const message = cleanText(decision.message, { multiline: true });
      if (message.length < 5) throw new ServiceError("Please explain what additional information is needed.");
      data = {
        ...base,
        status: "ADDITIONAL_INFORMATION_REQUIRED",
        adminMessage: message,
        infoRequestedAt: now,
      };
    }

    const upd = await tx.saleAuthorizationRequest.updateMany({
      where: { id: req.id, status: "PENDING_REVIEW", version: req.version },
      data: {
        ...data,
        ...(decision.type !== "REQUEST_INFO" ? { decidedById: admin.id } : {}),
      },
    });
    if (upd.count !== 1) {
      throw new ServiceError(
        "Another administrator has already acted on this request. Please reload to see its current status.",
        "CONFLICT",
      );
    }

    const comment =
      decision.type === "APPROVE"
        ? cleanText(decision.comment ?? "") || null
        : decision.type === "REJECT"
          ? cleanText(decision.reason)
          : cleanText(decision.message);

    await tx.requestStatusHistory.create({
      data: {
        requestId: req.id,
        fromStatus: req.status,
        toStatus: to,
        actorId: admin.id,
        actorRole: "ADMIN",
        actorName: admin.name,
        comment,
      },
    });
    await writeAudit(tx, {
      actorId: admin.id,
      action: `request.${decision.type.toLowerCase()}`,
      entityType: "SaleAuthorizationRequest",
      entityId: req.id,
      metadata: { reference: req.reference, from: req.status, to, authorizationNumber, comment },
      ip: admin.ip,
    });

    const href = `/portal/requests/${req.id}`;
    if (decision.type === "APPROVE") {
      const a = await notifyUser(tx, req.customerId, {
        type: "REQUEST_APPROVED",
        title: "Request approved",
        body: `Your request ${req.reference} for ${req.productName} has been approved.`,
        href,
      });
      const b = await notifyUser(tx, req.customerId, {
        type: "CERTIFICATE_READY",
        title: "Authorization certificate ready",
        body: `Authorization ${authorizationNumber} is ready to download.`,
        href,
      });
      emails.push(...[a, b].filter((m): m is OutgoingEmail => !!m));
    } else if (decision.type === "REJECT") {
      const m = await notifyUser(tx, req.customerId, {
        type: "REQUEST_REJECTED",
        title: "Request rejected",
        body: `Your request ${req.reference} was not approved. Reason: ${comment}`,
        href,
      });
      if (m) emails.push(m);
    } else {
      const m = await notifyUser(tx, req.customerId, {
        type: "INFO_REQUESTED",
        title: "More information needed",
        body: `For request ${req.reference}: ${comment}`,
        href,
      });
      if (m) emails.push(m);
    }

    return { reference: req.reference, status: to, authorizationNumber };
  });

  sendEmails(emails);
  return result;
}

// ───────────────────────── queries ─────────────────────────

const detailInclude = {
  attachments: { orderBy: { createdAt: "asc" } },
  history: { orderBy: { createdAt: "asc" } },
  product: { select: { id: true, slug: true, name: true, sku: true, units: true, status: true } },
  variant: { select: { id: true, name: true } },
  decidedBy: { select: { name: true } },
} satisfies Prisma.SaleAuthorizationRequestInclude;

/** A customer's own request. Returns null for anyone else's — no existence leak. */
export async function getCustomerRequest(customerId: string, id: string) {
  return db.saleAuthorizationRequest.findFirst({
    where: { id, customerId },
    include: detailInclude,
  });
}

export async function getAdminRequest(id: string) {
  const req = await db.saleAuthorizationRequest.findUnique({
    where: { id },
    include: {
      ...detailInclude,
      customer: { include: { customerProfile: true } },
    },
  });
  // Drafts are private to the customer until submitted.
  if (!req || req.status === "DRAFT") return null;
  return req;
}

export type RequestSort = "newest" | "oldest" | "value_desc" | "value_asc";

const orderBy = (sort: RequestSort): Prisma.SaleAuthorizationRequestOrderByWithRelationInput[] =>
  sort === "oldest"
    ? [{ createdAt: "asc" }]
    : sort === "value_desc"
      ? [{ totalPaise: "desc" }, { createdAt: "desc" }]
      : sort === "value_asc"
        ? [{ totalPaise: "asc" }, { createdAt: "desc" }]
        : [{ createdAt: "desc" }];

export type CustomerRequestFilters = {
  q?: string;
  status?: RequestStatus;
  sort?: RequestSort;
  page: number;
  pageSize: number;
};

export async function listCustomerRequests(customerId: string, f: CustomerRequestFilters) {
  const where: Prisma.SaleAuthorizationRequestWhereInput = {
    customerId,
    ...(f.status ? { status: f.status } : {}),
    ...(f.q
      ? {
          OR: [
            { reference: like(f.q) },
            { productName: like(f.q) },
            { productSku: like(f.q) },
            { buyerName: like(f.q) },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    db.saleAuthorizationRequest.findMany({
      where,
      orderBy: orderBy(f.sort ?? "newest"),
      skip: (f.page - 1) * f.pageSize,
      take: f.pageSize,
    }),
    db.saleAuthorizationRequest.count({ where }),
  ]);
  return paged(items, total, f.page, f.pageSize);
}

export type AdminRequestFilters = {
  q?: string;
  customer?: string;
  product?: string;
  status?: RequestStatus;
  from?: string; // YYYY-MM-DD (IST) — submission date
  to?: string;
  sort?: RequestSort;
  page: number;
  pageSize: number;
};

export async function listAdminRequests(f: AdminRequestFilters) {
  const submittedAt: Prisma.DateTimeNullableFilter = {};
  const from = f.from ? parseIstDate(f.from) : null;
  const to = f.to ? parseIstDate(f.to) : null;
  if (from) submittedAt.gte = from;
  if (to) submittedAt.lt = new Date(to.getTime() + 86_400_000);

  const and: Prisma.SaleAuthorizationRequestWhereInput[] = [{ status: f.status ?? { not: "DRAFT" } }];
  if (f.status === "DRAFT") and.length = 0; // drafts are never listed for admins
  if (f.q) {
    and.push({ OR: [{ reference: like(f.q) }, { authorizationNumber: like(f.q) }, { buyerName: like(f.q) }] });
  }
  if (f.customer) {
    and.push({
      customer: {
        OR: [
          { name: like(f.customer) },
          { email: like(f.customer) },
          { customerProfile: { businessName: like(f.customer) } },
        ],
      },
    });
  }
  if (f.product) and.push({ OR: [{ productName: like(f.product) }, { productSku: like(f.product) }] });
  if (from || to) and.push({ submittedAt });

  const where: Prisma.SaleAuthorizationRequestWhereInput = f.status === "DRAFT" ? { id: "none" } : { AND: and };
  const [items, total] = await Promise.all([
    db.saleAuthorizationRequest.findMany({
      where,
      include: { customer: { select: { name: true, email: true, customerProfile: { select: { businessName: true } } } } },
      orderBy: orderBy(f.sort ?? "newest"),
      skip: (f.page - 1) * f.pageSize,
      take: f.pageSize,
    }),
    db.saleAuthorizationRequest.count({ where }),
  ]);
  return paged(items, total, f.page, f.pageSize);
}

export type StatusCounts = Record<RequestStatus, number> & { total: number };

export async function customerStatusCounts(customerId: string): Promise<StatusCounts> {
  const rows = await db.saleAuthorizationRequest.groupBy({
    by: ["status"],
    where: { customerId },
    _count: { _all: true },
  });
  return toCounts(rows);
}

export async function adminStatusCounts(): Promise<StatusCounts> {
  const rows = await db.saleAuthorizationRequest.groupBy({
    by: ["status"],
    where: { status: { not: "DRAFT" } },
    _count: { _all: true },
  });
  return toCounts(rows);
}

function toCounts(rows: { status: RequestStatus; _count: { _all: number } }[]): StatusCounts {
  const c: StatusCounts = {
    DRAFT: 0,
    PENDING_REVIEW: 0,
    ADDITIONAL_INFORMATION_REQUIRED: 0,
    APPROVED: 0,
    REJECTED: 0,
    total: 0,
  };
  for (const r of rows) {
    c[r.status] = r._count._all;
    c.total += r._count._all;
  }
  return c;
}

// ───────────────────────── file access ─────────────────────────

/**
 * Looks up an attachment for download. Admins may read any attachment of a
 * submitted request; a customer only their own. Anyone else gets null, which
 * callers turn into a 404 so the existence of a file is never revealed.
 */
export async function getAttachmentForUser(
  user: { id: string; role: "ADMIN" | "CUSTOMER" },
  attachmentId: string,
) {
  const att = await db.requestAttachment.findUnique({
    where: { id: attachmentId },
    include: { request: { select: { customerId: true, status: true, reference: true } } },
  });
  if (!att) return null;
  if (user.role === "ADMIN") return att.request.status === "DRAFT" ? null : att;
  return att.request.customerId === user.id ? att : null;
}

export type { Paged };
