import { z } from "zod";
import {
  BUSINESS_TYPES,
  INDIAN_STATES,
  UNIT_OPTIONS,
} from "@/lib/config/company";
import { GST_RATES_BP, LIMITS, parseRupeesToPaise } from "@/lib/money";
import { addDays, parseIstDate, todayIst } from "@/lib/dates";

/**
 * Validation schemas shared by the browser forms (react-hook-form) and the
 * server actions. Every field is a string so that one schema serves both; the
 * server re-validates everything and converts to exact types (paise, ints).
 */

// ── primitives ──────────────────────────────────────────────

const required = (label: string, max = 200, min = 2) =>
  z
    .string()
    .trim()
    .min(min, min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const optionalText = (label: string, max: number) =>
  z.string().trim().max(max, `${label} must be at most ${max} characters`);

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "E-mail is required")
  .max(254)
  .pipe(z.email("Enter a valid e-mail address"));

const optionalEmail = z.union([z.literal(""), emailSchema]);

const PHONE_RE = /^(?:\+?91[\s-]?)?[6-9]\d{9}$/;
export const phoneSchema = z
  .string()
  .trim()
  .regex(PHONE_RE, "Enter a valid 10-digit Indian mobile number");
const optionalPhone = z.union([z.literal(""), phoneSchema]);

/** Normalises any accepted phone format to +91XXXXXXXXXX. */
export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  return `+91${digits.slice(-10)}`;
}

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(128, "Use at most 128 characters")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/\d/, "Include at least one number");

const gstinSchema = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
      "Enter a valid 15-character GSTIN",
    ),
]);

const pincodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code");

const stateSchema = z.enum(INDIAN_STATES, { error: "Select a state" });
const businessTypeSchema = z.enum(BUSINESS_TYPES, { error: "Select a business type" });

const isoDate = z
  .string()
  .refine((v) => parseIstDate(v) !== null, "Enter a valid date");

// ── accounts ────────────────────────────────────────────────

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const profileFieldsSchema = z.object({
  name: required("Full name", 100),
  phone: phoneSchema,
  businessName: required("Business name", 150),
  businessType: businessTypeSchema,
  gstin: gstinSchema,
  address: required("Address", 300, 5),
  city: required("City", 80),
  state: stateSchema,
  pincode: pincodeSchema,
});
export type ProfileInput = z.infer<typeof profileFieldsSchema>;

export const registerSchema = profileFieldsSchema
  .extend({
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
export type RegisterInput = z.infer<typeof registerSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const acceptInviteSchema = z
  .object({
    name: required("Full name", 100),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;

export const inviteAdminSchema = z.object({ email: emailSchema });

// ── sale authorization request ──────────────────────────────

const GST_STRINGS = GST_RATES_BP.map(String) as [string, ...string[]];

const quantitySchema = z
  .string()
  .trim()
  .regex(/^\d{1,7}$/, "Enter a whole number")
  .refine(
    (v) => Number(v) >= 1 && Number(v) <= LIMITS.maxQuantity,
    `Quantity must be between 1 and ${LIMITS.maxQuantity.toLocaleString("en-IN")}`,
  );

const unitPriceSchema = z.string().refine((v) => {
  const p = parseRupeesToPaise(v);
  return p !== null && p > 0n && p <= LIMITS.maxUnitPricePaise;
}, "Enter a price greater than zero, with at most 2 decimals (up to ₹1,00,00,000)");

const futureOrTodayDate = isoDate.refine((v) => {
  const d = parseIstDate(v);
  const min = parseIstDate(todayIst());
  const max = addDays(min!, 365);
  return !!d && d >= min! && d <= max;
}, "Expected sale date must be today or within the next 365 days");

export const saleDetailsSchema = z.object({
  productId: z.string().min(1, "Select a product"),
  variantId: z.string(),
  batchNumber: optionalText("Batch / serial number", 60),
  quantity: quantitySchema,
  unit: z.enum(UNIT_OPTIONS, { error: "Select a unit" }),
  unitPrice: unitPriceSchema,
  taxRate: z.enum(GST_STRINGS, { error: "Select a tax rate" }),
  buyerName: required("Buyer name", 120),
  buyerPhone: optionalPhone,
  buyerEmail: optionalEmail,
  saleLocation: required("Sale location", 200, 3),
  expectedSaleDate: futureOrTodayDate,
  remarks: optionalText("Remarks", 1000),
  billNumber: optionalText("Bill / quotation number", 60),
  billDate: z.union([
    z.literal(""),
    isoDate.refine((v) => v <= todayIst(), "Bill date cannot be in the future"),
  ]),
});
export type SaleDetailsInput = z.infer<typeof saleDetailsSchema>;

/**
 * Drafts may be incomplete. Only the product is mandatory; every other field
 * is validated only when it has been filled in.
 */
export const draftSchema = z.object({
  productId: z.string().min(1, "Select a product"),
  variantId: z.string().optional(),
  batchNumber: optionalText("Batch / serial number", 60).optional(),
  quantity: z.union([z.literal(""), quantitySchema]).optional(),
  unit: z.union([z.literal(""), z.enum(UNIT_OPTIONS)]).optional(),
  unitPrice: z.union([z.literal(""), unitPriceSchema]).optional(),
  taxRate: z.union([z.literal(""), z.enum(GST_STRINGS)]).optional(),
  buyerName: optionalText("Buyer name", 120).optional(),
  buyerPhone: optionalPhone.optional(),
  buyerEmail: optionalEmail.optional(),
  saleLocation: optionalText("Sale location", 200).optional(),
  expectedSaleDate: z.union([z.literal(""), isoDate]).optional(),
  remarks: optionalText("Remarks", 1000).optional(),
  billNumber: optionalText("Bill / quotation number", 60).optional(),
  billDate: z.union([z.literal(""), isoDate]).optional(),
});
export type DraftInput = z.infer<typeof draftSchema>;

export const decisionApproveSchema = z.object({
  requestId: z.string().min(1),
  comment: optionalText("Comment", 1000),
});
export const decisionRejectSchema = z.object({
  requestId: z.string().min(1),
  reason: required("Rejection reason", 1000, 5),
});
export const decisionInfoSchema = z.object({
  requestId: z.string().min(1),
  message: required("Message", 1000, 5),
});

// ── catalogue ───────────────────────────────────────────────

export const productSchema = z.object({
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9][A-Z0-9._-]{1,39}$/, "Use 2–40 letters, numbers, dot, dash or underscore"),
  name: required("Product name", 120),
  category: required("Category", 80),
  summary: required("Short summary", 200, 5),
  description: required("Description", 4000, 10),
  details: optionalText("Product details", 4000),
  units: z.array(z.enum(UNIT_OPTIONS)).min(1, "Select at least one unit"),
  variants: optionalText("Variants", 2000),
  status: z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]),
  isFeatured: z.boolean(),
});
export type ProductInput = z.infer<typeof productSchema>;

// ── careers & contact ───────────────────────────────────────

export const jobSchema = z.object({
  title: required("Job title", 120, 3),
  department: optionalText("Department", 80),
  location: required("Location", 120, 2),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"]),
  description: required("Description", 6000, 20),
  requirements: optionalText("Requirements", 4000),
  closesAt: z.union([z.literal(""), isoDate]),
  status: z.enum(["OPEN", "CLOSED"]),
});
export type JobInput = z.infer<typeof jobSchema>;

export const applicationSchema = z.object({
  jobId: z.string().min(1),
  applicantName: required("Full name", 100),
  email: emailSchema,
  phone: phoneSchema,
  coverNote: optionalText("Cover note", 2000),
});
export type ApplicationInput = z.infer<typeof applicationSchema>;

export const contactSchema = z.object({
  name: required("Name", 100),
  email: emailSchema,
  phone: optionalPhone,
  subject: required("Subject", 150, 3),
  message: required("Message", 3000, 10),
});
export type ContactInput = z.infer<typeof contactSchema>;

// ── settings ────────────────────────────────────────────────

export const settingsSchema = z.object({
  companyName: required("Company name", 150),
  tagline: optionalText("Tagline", 200),
  contactEmail: z.union([z.literal(""), emailSchema]),
  contactPhone: optionalText("Phone", 40),
  addressLine: optionalText("Address", 300),
  requirePrimaryBill: z.boolean(),
  certificateValidityDays: z
    .string()
    .trim()
    .regex(/^\d{0,4}$/, "Enter a number of days, or leave blank for no expiry"),
  signatoryName: optionalText("Signatory name", 100),
  signatoryTitle: optionalText("Signatory title", 100),
  notifyAdminsOnNewCustomer: z.boolean(),
});
export type SettingsInput = z.infer<typeof settingsSchema>;

export const pageContentSchema = z.object({
  slug: z.enum(["privacy", "terms"]),
  title: required("Title", 120, 3),
  body: required("Content", 20000, 10),
});

// ── helpers ─────────────────────────────────────────────────

export type ActionResult<T = undefined> =
  | ({ ok: true; redirectTo?: string } & ([T] extends [undefined] ? object : { data: T }))
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Flattens a ZodError into { field: firstMessage }. */
export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

export function invalid(error: z.ZodError): { ok: false; error: string; fieldErrors: Record<string, string> } {
  return {
    ok: false,
    error: "Please correct the highlighted fields.",
    fieldErrors: fieldErrorsOf(error),
  };
}
