import type {
  ApplicationStatus,
  ContactStatus,
  EmploymentType,
  RequestStatus,
} from "@/generated/prisma/enums";

export type Tone = "neutral" | "info" | "warning" | "success" | "danger";

export const requestStatusMeta: Record<RequestStatus, { label: string; tone: Tone; hint: string }> = {
  DRAFT: {
    label: "Draft",
    tone: "neutral",
    hint: "Not submitted yet. Only you can see it.",
  },
  PENDING_REVIEW: {
    label: "Pending review",
    tone: "info",
    hint: "Submitted and waiting for the company to review.",
  },
  ADDITIONAL_INFORMATION_REQUIRED: {
    label: "Information required",
    tone: "warning",
    hint: "The reviewer needs more information before deciding.",
  },
  APPROVED: {
    label: "Approved",
    tone: "success",
    hint: "The sale is authorized.",
  },
  REJECTED: {
    label: "Rejected",
    tone: "danger",
    hint: "The sale was not authorized.",
  },
};

export const employmentTypeLabel: Record<EmploymentType, string> = {
  FULL_TIME: "Full time",
  PART_TIME: "Part time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
};

export const applicationStatusMeta: Record<ApplicationStatus, { label: string; tone: Tone }> = {
  NEW: { label: "New", tone: "info" },
  REVIEWING: { label: "Reviewing", tone: "warning" },
  SHORTLISTED: { label: "Shortlisted", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
};

export const contactStatusMeta: Record<ContactStatus, { label: string; tone: Tone }> = {
  NEW: { label: "New", tone: "info" },
  READ: { label: "Read", tone: "neutral" },
  RESOLVED: { label: "Resolved", tone: "success" },
};

export const attachmentKindLabel = {
  BILL: "Bill",
  INVOICE: "Invoice",
  QUOTATION: "Quotation",
  SUPPORTING: "Supporting document",
} as const;

/** Attachment kinds that satisfy the "primary bill / quotation" requirement. */
export const PRIMARY_DOCUMENT_KINDS = ["BILL", "INVOICE", "QUOTATION"] as const;
