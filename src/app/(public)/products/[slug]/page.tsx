import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProductImage } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { getActiveProductBySlug } from "@/lib/services/products";
import { getSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getActiveProductBySlug((await params).slug);
  return p ? { title: p.name, description: p.summary } : { title: "Product not found" };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, user] = await Promise.all([params, getSessionUser()]);
  const p = await getActiveProductBySlug(slug);
  if (!p) notFound();
  const units = p.units.split(",").map((u) => u.trim()).filter(Boolean);
  const cta = user?.role === "CUSTOMER" ? `/portal/requests/new?product=${p.id}` : user ? "/admin/products" : `/login?next=${encodeURIComponent("/portal/requests/new")}`;

  return (
    <section className="container-page py-8 md:py-12">
      <Link href="/products" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-forest-700 hover:underline"><ArrowLeft className="size-4" aria-hidden />All products</Link>
      <div className="grid gap-8 md:grid-cols-[1fr_1.1fr] lg:gap-12">
        <div className="aspect-[4/3] overflow-hidden rounded-xl border border-line bg-forest-50 shadow-card"><ProductImage id={p.id} hasImage={!!p.imageKey} name={p.name} /></div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf-600">{p.category.name}</p>
          <h1 className="mt-1 font-display text-3xl text-forest-900 md:text-4xl">{p.name}</h1>
          <p className="mt-1 text-sm text-ink-muted">Product code <span className="font-mono text-ink-soft">{p.sku}</span></p>
          <p className="mt-5 whitespace-pre-line leading-relaxed text-ink-soft">{p.description}</p>

          <Card className="mt-6"><CardBody className="grid gap-4 sm:grid-cols-2">
            <div><p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Sold in</p><p className="mt-0.5 text-sm">{units.join(", ")}</p></div>
            <div><p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Variants</p><p className="mt-0.5 text-sm">{p.variants.length ? p.variants.map((v) => v.name).join(", ") : "Standard"}</p></div>
          </CardBody></Card>

          {p.details && (
            <div className="mt-6"><h2 className="text-sm font-semibold uppercase tracking-wide text-forest-700">Product details</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{p.details}</p></div>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link href={cta}>Request sale authorization</Link></Button>
            <Button asChild size="lg" variant="outline"><Link href="/contact">Ask a question</Link></Button>
          </div>
        </div>
      </div>
    </section>
  );
}
