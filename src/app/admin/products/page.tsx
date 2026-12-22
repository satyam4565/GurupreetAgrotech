import type { Metadata } from "next";
import Link from "next/link";
import { Package, Plus, Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { listAdminProducts } from "@/lib/services/products";
import { clampPage } from "@/lib/services/query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/fields";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import type { ProductStatus } from "@/generated/prisma/enums";

export const metadata: Metadata = { title: "Manage Products" };
export const dynamic = "force-dynamic";

const statusTone: Record<ProductStatus, "success" | "warning" | "neutral"> = {
  ACTIVE: "success",
  INACTIVE: "warning",
  ARCHIVED: "neutral",
};

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 80) || undefined;
  const status = (["ACTIVE", "INACTIVE", "ARCHIVED"].includes(sp.status ?? "")
    ? sp.status
    : undefined) as ProductStatus | undefined;
  const page = clampPage(sp.page);

  const res = await listAdminProducts({ q, status, page, pageSize: 15 });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products Catalogue"
        description="Manage the official products available for sale authorization."
        actions={
          <Button asChild className="rounded-full px-5">
            <Link href="/admin/products/new"><Plus /> Add Product</Link>
          </Button>
        }
      />

      <form className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <Input name="q" defaultValue={q} placeholder="Search by product name or SKU..." className="pl-10" />
        </div>
        <Select name="status" defaultValue={status ?? ""} className="sm:w-44" aria-label="Status">
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="ARCHIVED">Archived</option>
        </Select>
        <Button type="submit">Filter</Button>
        {(q || status) && <Button asChild variant="outline"><Link href="/admin/products">Clear</Link></Button>}
      </form>

      <Card className="overflow-hidden">
        {res.items.length === 0 ? (
          <EmptyState
            icon={<Package />}
            title="No products found"
            action={<Button asChild className="rounded-full"><Link href="/admin/products/new"><Plus /> Add Product</Link></Button>}
          >
            Add your first catalogue product so dealers can submit authorization requests.
          </EmptyState>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-cream/70 text-xs uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Product</th>
                    <th className="px-5 py-3.5 font-semibold">Category</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Requests</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {res.items.map((p) => (
                    <tr key={p.id} className="transition-colors hover:bg-forest-50/40">
                      <td className="px-5 py-4">
                        <Link href={`/admin/products/${p.id}`} className="font-semibold text-forest-800 hover:underline">
                          {p.name}
                        </Link>
                        <p className="font-mono text-xs text-ink-muted">{p.sku}{p.isFeatured ? " · Featured" : ""}</p>
                      </td>
                      <td className="px-5 py-4 text-ink-soft">{p.category.name}</td>
                      <td className="px-5 py-4"><Badge tone={statusTone[p.status]}>{p.status}</Badge></td>
                      <td className="px-5 py-4 text-right font-medium tabular">{p._count.requests}</td>
                      <td className="px-5 py-4 text-right">
                        <Button asChild size="sm" variant="outline" className="rounded-full">
                          <Link href={`/admin/products/${p.id}`}>Edit</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={res.page}
              pageCount={res.pageCount}
              total={res.total}
              pageSize={res.pageSize}
              basePath="/admin/products"
              params={{ q, status }}
            />
          </>
        )}
      </Card>
    </div>
  );
}
