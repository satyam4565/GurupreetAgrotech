import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus2, Leaf, Package, Search } from "lucide-react";
import { requireCustomer } from "@/lib/auth/guards";
import { listActiveProducts, listCategories } from "@/lib/services/products";
import { clampPage } from "@/lib/services/query";
import { ProductImage } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/fields";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Products Catalogue" };
export const dynamic = "force-dynamic";

export default async function PortalProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  await requireCustomer();
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 80) || undefined;
  const page = clampPage(sp.page);
  const [categories, res] = await Promise.all([
    listCategories(),
    listActiveProducts({ q, category: sp.category, page, pageSize: 12 }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Official Product Catalogue"
        description="Select a product below to start a new sale authorization request."
      />

      <form className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <Input name="q" defaultValue={q} placeholder="Search by product name or SKU..." className="pl-10" />
        </div>
        <Select name="category" defaultValue={sp.category ?? ""} className="sm:w-52" aria-label="Filter by category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </Select>
        <Button type="submit">Search</Button>
        {(q || sp.category) && (
          <Button asChild variant="outline"><Link href="/portal/products">Clear</Link></Button>
        )}
      </form>

      {res.items.length === 0 ? (
        <Card>
          <EmptyState icon={<Package />} title="No products found">
            {q || sp.category ? "Try a different search or clear filters." : "No active products have been published yet."}
          </EmptyState>
        </Card>
      ) : (
        <>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {res.items.map((p) => (
              <li key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-paper p-2 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift">
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-forest-50">
                  <ProductImage id={p.id} hasImage={!!p.imageKey} name={p.name} />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-paper/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-forest-800 shadow-card backdrop-blur">
                    <Leaf className="size-3 text-leaf-600" aria-hidden />{p.category.name}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-3.5">
                  <p className="font-mono text-xs text-ink-muted">{p.sku}</p>
                  <h3 className="mt-1 text-base font-semibold text-ink">{p.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-ink-muted">{p.summary}</p>
                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <Button asChild size="sm" className="flex-1 rounded-full">
                      <Link href={`/portal/requests/new?product=${p.id}`}>
                        <FilePlus2 /> Request authorization
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline" className="rounded-full">
                      <Link href={`/products/${p.slug}`}>Details</Link>
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {res.pageCount > 1 && (
            <Card className="overflow-hidden">
              <Pagination
                page={res.page}
                pageCount={res.pageCount}
                total={res.total}
                pageSize={res.pageSize}
                basePath="/portal/products"
                params={{ q, category: sp.category }}
              />
            </Card>
          )}
        </>
      )}
    </div>
  );
}
