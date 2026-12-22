import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Package } from "lucide-react";
import { requireCustomer } from "@/lib/auth/guards";
import { productPickerOptions } from "@/lib/services/products";
import { getSettings } from "@/lib/services/settings";
import { todayIst } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { RequestForm } from "@/components/portal/request-form";

export const metadata: Metadata = { title: "New Authorization Request" };
export const dynamic = "force-dynamic";

export default async function NewPortalRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>;
}) {
  await requireCustomer();
  const sp = await searchParams;
  const [products, settings] = await Promise.all([productPickerOptions(), getSettings()]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="New Authorization Request"
        description="Fill in the proposed sale details, attach your bill or quotation, and submit for company review."
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link href="/portal/requests"><ArrowLeft /> Back to requests</Link>
          </Button>
        }
      />

      {products.length === 0 ? (
        <Card>
          <EmptyState icon={<Package />} title="No active products in the catalogue">
            The company has not published any active products yet. Please check back soon or contact the company.
          </EmptyState>
        </Card>
      ) : (
        <RequestForm
          products={products}
          requirePrimaryBill={settings.requirePrimaryBill}
          defaultProductId={products.some((p) => p.id === sp.product) ? sp.product : undefined}
          todayStr={todayIst()}
        />
      )}
    </div>
  );
}
