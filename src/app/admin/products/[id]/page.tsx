import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { getAdminProduct, listAllCategoryNames, parseUnits } from "@/lib/services/products";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/states";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "Edit Product" };
export const dynamic = "force-dynamic";

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const [product, categories] = await Promise.all([getAdminProduct(id), listAllCategoryNames()]);
  if (!product) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={`Edit ${product.name}`}
        description={`SKU: ${product.sku}`}
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link href="/admin/products"><ArrowLeft /> Back to products</Link>
          </Button>
        }
      />
      <ProductForm
        categories={categories}
        initial={{
          id: product.id,
          sku: product.sku,
          name: product.name,
          category: product.category.name,
          summary: product.summary,
          description: product.description,
          details: product.details ?? "",
          units: parseUnits(product.units),
          variants: product.variants.map((v) => v.name).join("\n"),
          status: product.status,
          isFeatured: product.isFeatured,
          hasImage: !!product.imageKey,
        }}
      />
    </div>
  );
}
