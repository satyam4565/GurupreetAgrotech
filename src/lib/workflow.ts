import type { RequestStatus, Role } from "@/generated/prisma/enums";

/**
 * The authorization state machine. This file is pure (no I/O) so the rules
 * can be unit-tested exhaustively. The service layer enforces them with
 * conditional database writes, so they hold even under concurrent requests.
 *
 *   DRAFT ──submit──▶ PENDING_REVIEW ──approve──▶ APPROVED        (final)
 *                          │  ▲  └─────reject───▶ REJECTED        (final)
 *             request info │  │ resubmit
 *                          ▼  │
 *            ADDITIONAL_INFORMATION_REQUIRED
 */

export const ALL_STATUSES: RequestStatus[] = [
  "DRAFT",
  "PENDING_REVIEW",
  "ADDITIONAL_INFORMATION_REQUIRED",
  "APPROVED",
  "REJECTED",
];

export const FINAL_STATUSES: RequestStatus[] = ["APPROVED", "REJECTED"];

/** Statuses in which the customer may still change the request's content. */
export const CUSTOMER_EDITABLE: RequestStatus[] = ["DRAFT", "ADDITIONAL_INFORMATION_REQUIRED"];

type Rule = { from: RequestStatus; to: RequestStatus; by: Role };

const RULES: Rule[] = [
  { from: "DRAFT", to: "PENDING_REVIEW", by: "CUSTOMER" },
  { from: "ADDITIONAL_INFORMATION_REQUIRED", to: "PENDING_REVIEW", by: "CUSTOMER" },
  { from: "PENDING_REVIEW", to: "APPROVED", by: "ADMIN" },
  { from: "PENDING_REVIEW", to: "REJECTED", by: "ADMIN" },
  { from: "PENDING_REVIEW", to: "ADDITIONAL_INFORMATION_REQUIRED", by: "ADMIN" },
];

export function canTransition(from: RequestStatus, to: RequestStatus, by: Role): boolean {
  return RULES.some((r) => r.from === from && r.to === to && r.by === by);
}

export function isFinal(status: RequestStatus): boolean {
  return FINAL_STATUSES.includes(status);
}

export function isCustomerEditable(status: RequestStatus): boolean {
  return CUSTOMER_EDITABLE.includes(status);
}

/** A certificate may exist only for an approved request. */
export function canIssueCertificate(status: RequestStatus): boolean {
  return status === "APPROVED";
}

/** Whether an issued authorization is currently valid (approved and unexpired). */
export function isAuthorizationValid(
  status: RequestStatus,
  validUntil: Date | null,
  now: Date = new Date(),
): boolean {
  return status === "APPROVED" && (!validUntil || validUntil > now);
}
