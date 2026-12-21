import { cache } from "react";
import { db } from "@/lib/db";
import { companyConfig } from "@/lib/config/company";
import { writeAudit } from "@/lib/services/audit";
import type { SettingsInput } from "@/lib/validation/schemas";
import { cleanText } from "@/lib/utils";

/** Returns the settings row, creating it with defaults on first use. */
export async function loadSettings() {
  const existing = await db.companySettings.findUnique({ where: { id: "singleton" } });
  if (existing) return existing;
  try {
    return await db.companySettings.create({ data: { id: "singleton" } });
  } catch {
    // Lost a creation race with another request — read the winner's row.
    return db.companySettings.findUniqueOrThrow({ where: { id: "singleton" } });
  }
}

export const getSettings = cache(loadSettings);

/** Public-facing company details: DB values with documented placeholders. */
export async function getCompanyProfile() {
  const s = await getSettings();
  return {
    name: s.companyName || companyConfig.legalName,
    tagline: s.tagline || companyConfig.tagline,
    email: s.contactEmail,
    phone: s.contactPhone,
    address: s.addressLine,
    hasLogo: !!s.logoKey,
    signatoryName: s.signatoryName,
    signatoryTitle: s.signatoryTitle,
  };
}

export async function updateSettings(adminId: string, input: SettingsInput, ip?: string) {
  const validity = input.certificateValidityDays === "" ? null : Number(input.certificateValidityDays);
  const data = {
    companyName: cleanText(input.companyName),
    tagline: cleanText(input.tagline) || null,
    contactEmail: input.contactEmail || null,
    contactPhone: cleanText(input.contactPhone) || null,
    addressLine: cleanText(input.addressLine) || null,
    requirePrimaryBill: input.requirePrimaryBill,
    certificateValidityDays: validity && validity > 0 ? validity : null,
    signatoryName: cleanText(input.signatoryName) || null,
    signatoryTitle: cleanText(input.signatoryTitle) || null,
    notifyAdminsOnNewCustomer: input.notifyAdminsOnNewCustomer,
  };
  await loadSettings();
  await db.$transaction(async (tx) => {
    await tx.companySettings.update({ where: { id: "singleton" }, data });
    await writeAudit(tx, {
      actorId: adminId,
      action: "settings.update",
      entityType: "CompanySettings",
      entityId: "singleton",
      metadata: data,
      ip,
    });
  });
}

export async function getPage(slug: "privacy" | "terms") {
  return db.pageContent.findUnique({ where: { slug } });
}

export async function savePage(
  adminId: string,
  input: { slug: "privacy" | "terms"; title: string; body: string },
  ip?: string,
) {
  await db.$transaction(async (tx) => {
    await tx.pageContent.upsert({
      where: { slug: input.slug },
      create: { ...input, updatedById: adminId },
      update: { title: input.title, body: input.body, updatedById: adminId },
    });
    await writeAudit(tx, {
      actorId: adminId,
      action: "page.update",
      entityType: "PageContent",
      entityId: input.slug,
      ip,
    });
  });
}
