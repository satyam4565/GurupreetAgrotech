import type { Metadata } from "next";
import { PageBanner } from "@/components/site/parts";
import { VerifyForm } from "@/components/forms/verify-form";
import { Card, CardBody } from "@/components/ui/card";
import { verifyAuthorization } from "@/lib/services/verification";
import { consume } from "@/lib/auth/rate-limit";
import { getClientIp } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Verify an authorization", description: "Check that a sale authorization number issued by the company is valid." };
export const dynamic = "force-dynamic";

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  // A scanned QR code lands here with ?ref= and is checked immediately (rate limited).
  let initial = null;
  if (ref) {
    const limit = await consume(`verify:ip:${await getClientIp()}`, 30, 10 * 60);
    if (limit.allowed) initial = await verifyAuthorization(ref.slice(0, 60));
  }
  return (
    <>
      <PageBanner eyebrow="Verification" title="Verify an authorization">Enter the authorization number printed on the certificate, or scan its QR code.</PageBanner>
      <section className="container-page max-w-2xl py-10">
        <Card><CardBody><VerifyForm initialRef={ref?.slice(0, 60)} initialResult={initial} /></CardBody></Card>
      </section>
    </>
  );
}
