import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { getPage, getSettings } from "@/lib/services/settings";
import { defaultLegal } from "@/lib/config/legal";
import { listAdminAccounts } from "@/lib/services/accounts";
import { formatDate } from "@/lib/dates";
import { PageHeader } from "@/components/ui/states";
import { SettingsForms } from "@/components/admin/settings-forms";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const admin = await requireAdmin();
  const [settings, { admins, invitations }, privacy, terms] = await Promise.all([
    getSettings(),
    listAdminAccounts(),
    getPage("privacy"),
    getPage("terms"),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Settings"
        description="Configure company contact details, logo, certificate rules, admin team, and legal pages."
      />

      <SettingsForms
        initialSettings={{
          companyName: settings.companyName,
          tagline: settings.tagline ?? "",
          contactEmail: settings.contactEmail ?? "",
          contactPhone: settings.contactPhone ?? "",
          addressLine: settings.addressLine ?? "",
          requirePrimaryBill: settings.requirePrimaryBill,
          certificateValidityDays:
            settings.certificateValidityDays != null ? String(settings.certificateValidityDays) : "",
          signatoryName: settings.signatoryName ?? "",
          signatoryTitle: settings.signatoryTitle ?? "",
          notifyAdminsOnNewCustomer: settings.notifyAdminsOnNewCustomer,
        }}
        hasLogo={!!settings.logoKey}
        admins={admins.map((a) => ({
          id: a.id,
          name: a.name,
          email: a.email,
          isActive: a.isActive,
        }))}
        invitations={invitations.map((inv) => ({
          id: inv.id,
          email: inv.email,
          expiresLabel: formatDate(inv.expiresAt),
        }))}
        currentAdminId={admin.id}
        privacy={{ title: privacy?.title ?? defaultLegal.privacy.title, body: privacy?.body ?? defaultLegal.privacy.body }}
        terms={{ title: terms?.title ?? defaultLegal.terms.title, body: terms?.body ?? defaultLegal.terms.body }}
      />
    </div>
  );
}
