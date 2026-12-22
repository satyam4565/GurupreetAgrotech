import type { Metadata } from "next";
import { requireCustomer } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { BUSINESS_TYPES, INDIAN_STATES } from "@/lib/config/company";
import { PageHeader } from "@/components/ui/states";
import { ProfileForms } from "@/components/portal/profile-forms";

export const metadata: Metadata = { title: "My Profile" };
export const dynamic = "force-dynamic";

export default async function PortalProfilePage() {
  const user = await requireCustomer();
  const profile = await db.customerProfile.findUnique({ where: { userId: user.id } });

  const businessType = (BUSINESS_TYPES as readonly string[]).includes(profile?.businessType ?? "")
    ? (profile!.businessType as (typeof BUSINESS_TYPES)[number])
    : BUSINESS_TYPES[0];

  const state = (INDIAN_STATES as readonly string[]).includes(profile?.state ?? "")
    ? (profile!.state as (typeof INDIAN_STATES)[number])
    : INDIAN_STATES[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="Manage your business details and account password."
      />

      <ProfileForms
        email={user.email}
        initial={{
          name: user.name,
          phone: profile?.phone ?? "",
          businessName: profile?.businessName ?? "",
          businessType,
          gstin: profile?.gstin ?? "",
          address: profile?.address ?? "",
          city: profile?.city ?? "",
          state,
          pincode: profile?.pincode ?? "",
        }}
      />
    </div>
  );
}
