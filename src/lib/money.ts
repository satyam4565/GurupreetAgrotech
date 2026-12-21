/**
 * Money helpers. All amounts are integer paise (1 ₹ = 100 paise) held in
 * BigInt, so there is never any floating-point rounding. Tax rates are in
 * basis points (1800 = 18%).
 */

/** GST slabs customers can choose from, in basis points. */
export const GST_RATES_BP = [0, 500, 1200, 1800, 2800] as const;

export const LIMITS = {
  /** Max unit price: ₹1,00,00,000. */
  maxUnitPricePaise: 1_000_000_000n,
  maxQuantity: 1_000_000,
} as const;

/** Parses a rupee string ("1,250.5", "₹ 99") to paise, or null when invalid. */
export function parseRupeesToPaise(input: string): bigint | null {
  const s = input.replace(/[₹,\s]/g, "");
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(s)) return null;
  const [rupees, fraction = ""] = s.split(".");
  return BigInt(rupees) * 100n + BigInt(fraction.padEnd(2, "0") || "0");
}

/** Converts paise to a plain decimal string like "1250.50" (for form fields). */
export function paiseToRupeeString(paise: bigint | number): string {
  const p = BigInt(paise);
  const neg = p < 0n;
  const abs = neg ? -p : p;
  const rupees = abs / 100n;
  const rem = abs % 100n;
  return `${neg ? "-" : ""}${rupees}.${rem.toString().padStart(2, "0")}`;
}

/** Indian digit grouping: 1234567 → "12,34,567". */
function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${rest},${last3}`;
}

/** Formats paise as ₹ with Indian grouping, e.g. "₹12,34,567.50". */
export function formatInr(paise: bigint | number | null | undefined): string {
  if (paise === null || paise === undefined) return "—";
  const p = BigInt(paise);
  const neg = p < 0n;
  const abs = neg ? -p : p;
  const rupees = (abs / 100n).toString();
  const rem = (abs % 100n).toString().padStart(2, "0");
  return `${neg ? "-" : ""}₹${groupIndian(rupees)}.${rem}`;
}

/** Same as formatInr but with the "INR" prefix, safe for PDF standard fonts. */
export function formatInrPlain(paise: bigint | number): string {
  return formatInr(paise).replace("₹", "INR ");
}

export function formatNumberIndian(n: number): string {
  const neg = n < 0;
  const [int, frac] = Math.abs(n).toString().split(".");
  return `${neg ? "-" : ""}${groupIndian(int)}${frac ? "." + frac : ""}`;
}

export function formatTaxRate(bp: number): string {
  const whole = bp / 100;
  return `${Number.isInteger(whole) ? whole : whole.toFixed(2)}%`;
}

export type Totals = {
  subtotalPaise: bigint;
  taxPaise: bigint;
  totalPaise: bigint;
};

/**
 * Server-authoritative total calculation. Tax is rounded half-up to the
 * nearest paisa. The client uses this same function only for a live preview.
 */
export function computeTotals(
  unitPricePaise: bigint,
  quantity: number,
  taxRateBp: number,
): Totals {
  const subtotalPaise = unitPricePaise * BigInt(quantity);
  const taxPaise = (subtotalPaise * BigInt(taxRateBp) + 5000n) / 10000n;
  return { subtotalPaise, taxPaise, totalPaise: subtotalPaise + taxPaise };
}
