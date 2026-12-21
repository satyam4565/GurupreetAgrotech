import type { Metadata } from "next";
import Link from "next/link";
import { PackageSearch, RotateCcw } from "lucide-react";
import { PageBanner, ProductCard } from "@/components/site/parts";
import { ProductsToolbar } from "@/components/site/products-toolbar";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { listActiveProducts, listCategories } from "@/lib/services/products";
import { clampPage } from "@/lib/services/query";

export const metadata: Metadata = { title: "Products", description: "The Gurupreet Agrotech product catalogue." };
export const dynamic = "force-dynamic";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 80) || undefined;
  const page = clampPage(sp.page);
  const [categories, res] = await Promise.all([listCategories(), listActiveProducts({ q, category: sp.category, page, pageSize: 12 })]);

  const hasFilters = Boolean(q || sp.category);

  return (
    <>
      <PageBanner eyebrow="Products" title="Our product catalogue">Only products listed here can be submitted for sale authorization.</PageBanner>

      <section className="container-page py-10 md:py-14">
        <ProductsToolbar
          categories={categories.map((c) => ({ id: c.id, slug: c.slug, name: c.name }))}
          initialQuery={q}
          initialCategory={sp.category}
          total={res.total}
        />

        {res.items.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-line-strong bg-paper px-6 py-16 text-center shadow-card">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-forest-50 text-forest-700 ring-1 ring-forest-100">
              <PackageSearch className="size-6" aria-hidden />
            </span>
            <h2 className="mt-5 font-display text-2xl text-forest-900">No products found</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
              {hasFilters
                ? `We could not find any catalogue products matching${q ? ` “${q}”` : ""}${sp.category ? " in the selected category" : ""}. Try another keyword or clear your filters.`
                : "No products have been published yet. Please check back soon."}
            </p>
            {hasFilters && (
              <Button asChild variant="outline" className="mt-6 rounded-full">
                <Link href="/products"><RotateCcw /> Clear all filters</Link>
              </Button>
            )}
          </div>
        ) : (
          <>
            <ul className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {res.items.map((p) => (
                <li key={p.id} className="h-full">
                  <ProductCard p={p} />
                </li>
              ))}
            </ul>
            {res.pageCount > 1 && (
              <div className="mt-10 overflow-hidden rounded-2xl border border-line bg-paper shadow-card">
                <Pagination page={res.page} pageCount={res.pageCount} total={res.total} pageSize={res.pageSize} basePath="/products" params={{ q, category: sp.category }} />
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
