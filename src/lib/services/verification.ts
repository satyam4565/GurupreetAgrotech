import { db } from "@/lib/db";
import { isAuthorizationValid } from "@/lib/workflow";

export type PublicVerification =
  | { found: false }
  | {
      found: true;
      valid: boolean;
      state: "VALID" | "EXPIRED" | "NOT_AUTHORIZED";
      authorizationNumber: string;
      productName: string;
      productCode: string;
      issuedAt: Date | null;
      validUntil: Date | null;
    };

/**
 * Public certificate verification.
 *
 * PRIVACY: this returns ONLY product identity, validity state and dates.
 * It must never expose the customer, buyer, price, quantity, documents or
 * anything personal. The query deliberately selects just those columns so
 * private fields cannot leak by accident.
 */
export async function verifyAuthorization(reference: string): Promise<PublicVerification> {
  const ref = reference.trim().toUpperCase();
  if (!/^GA-AUTH-\d{4}-\d{6}-[A-Z0-9]{4}$/.test(ref)) return { found: false };

  const r = await db.saleAuthorizationRequest.findUnique({
    where: { authorizationNumber: ref },
    select: {
      status: true,
      authorizationNumber: true,
      productName: true,
      productSku: true,
      authorizationIssuedAt: true,
      authorizationValidUntil: true,
    },
  });
  if (!r || !r.authorizationNumber) return { found: false };

  const valid = isAuthorizationValid(r.status, r.authorizationValidUntil);
  return {
    found: true,
    valid,
    state: valid ? "VALID" : r.status === "APPROVED" ? "EXPIRED" : "NOT_AUTHORIZED",
    authorizationNumber: r.authorizationNumber,
    productName: r.productName,
    productCode: r.productSku,
    issuedAt: r.authorizationIssuedAt,
    validUntil: r.authorizationValidUntil,
  };
}
