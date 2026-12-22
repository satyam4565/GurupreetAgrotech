import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { listAllCategoryNames } from "@/lib/services/products";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/states";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "New Product" };
export const dynamic = "force-dynamic";

export default async function AdminNewProductPage() {
  await requireAdmin();
  const categories = await listAllCategoryNames();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Add Product"
        description="Create a new product in the official catalogue."
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link href="/admin/products"><ArrowLeft /> Back to products</Link>
          </Button>
        }
      />
      <ProductForm categories={categories} />
    </div>
  );
}
