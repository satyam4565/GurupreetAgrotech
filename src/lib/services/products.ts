import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import type { ProductStatus } from "@/generated/prisma/enums";
import { ServiceError } from "@/lib/auth/guards";
import { productSchema } from "@/lib/validation/schemas";
import { cleanText, slugify } from "@/lib/utils";
import { writeAudit } from "@/lib/services/audit";
import { like, paged } from "@/lib/services/query";
import { IMAGE_KINDS, deleteStored, storeFile, validateUpload } from "@/lib/storage/files";

export const parseUnits = (units: string) =>
  units
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);

// ───────────────────────── public / customer catalogue ─────────────────────────

export async function listCategories() {
  return db.productCategory.findMany({
    where: { products: { some: { status: "ACTIVE" } } },
    orderBy: { name: "asc" },
  });
}

/** Active products only — the public catalogue and the customer picker. */
export async function listActiveProducts(opts: { q?: string; category?: string; page?: number; pageSize?: number } = {}) {
  const page = opts.page ?? 1;
  const pageSize = opts.pageSize ?? 12;
  const where: Prisma.ProductWhereInput = {
    status: "ACTIVE",
    ...(opts.category ? { category: { slug: opts.category } } : {}),
    ...(opts.q
      ? { OR: [{ name: like(opts.q) }, { sku: like(opts.q) }, { summary: like(opts.q) }] }
      : {}),
  };
  const [items, total] = await Promise.all([
    db.product.findMany({
      where,
      select: {
        id: true,
        sku: true,
        slug: true,
        name: true,
        summary: true,
        imageKey: true,
        isFeatured: true,
        category: { select: { id: true, name: true, slug: true } },
      },
      orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.product.count({ where }),
  ]);
  return paged(items, total, page, pageSize);
}

export async function featuredProducts(take = 4) {
  return db.product.findMany({
    where: { status: "ACTIVE" },
    select: {
      id: true,
      sku: true,
      slug: true,
      name: true,
      summary: true,
      imageKey: true,
      category: { select: { name: true } },
    },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    take,
  });
}

export async function getActiveProductBySlug(slug: string) {
  return db.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: { category: true, variants: { where: { isActive: true }, orderBy: { name: "asc" } } },
  });
}

/** Everything the new-request form needs for the product picker. */
export async function productPickerOptions() {
  const products = await db.product.findMany({
    where: { status: "ACTIVE" },
    include: { category: true, variants: { where: { isActive: true }, orderBy: { name: "asc" } } },
    orderBy: { name: "asc" },
  });
  return products.map((p) => ({
    id: p.id,
    sku: p.sku,
    name: p.name,
    category: p.category.name,
    units: parseUnits(p.units),
    variants: p.variants.map((v) => ({ id: v.id, name: v.name })),
  }));
}

export async function getProductImage(id: string) {
  const p = await db.product.findUnique({ where: { id }, select: { imageKey: true, imageMime: true, status: true } });
  // Product images are public marketing assets, but only for active products.
  return p && p.imageKey && p.status === "ACTIVE" ? p : null;
}

// ───────────────────────── admin ─────────────────────────

export async function listAdminProducts(opts: { q?: string; status?: ProductStatus; page: number; pageSize: number }) {
  const where: Prisma.ProductWhereInput = {
    ...(opts.status ? { status: opts.status } : {}),
    ...(opts.q ? { OR: [{ name: like(opts.q) }, { sku: like(opts.q) }] } : {}),
  };
  const [items, total] = await Promise.all([
    db.product.findMany({
      where,
      include: { category: true, _count: { select: { requests: true, variants: true } } },
      orderBy: { updatedAt: "desc" },
      skip: (opts.page - 1) * opts.pageSize,
      take: opts.pageSize,
    }),
    db.product.count({ where }),
  ]);
  return paged(items, total, opts.page, opts.pageSize);
}

export async function getAdminProduct(id: string) {
  return db.product.findUnique({
    where: { id },
    include: { category: true, variants: { orderBy: { name: "asc" } }, _count: { select: { requests: true } } },
  });
}

export async function listAllCategoryNames() {
  return (await db.productCategory.findMany({ orderBy: { name: "asc" }, select: { name: true } })).map((c) => c.name);
}

async function uniqueSlug(tx: Prisma.TransactionClient, base: string, excludeId?: string) {
  const root = slugify(base) || "product";
  let slug = root;
  for (let i = 2; i < 200; i++) {
    const clash = await tx.product.findUnique({ where: { slug } });
    if (!clash || clash.id === excludeId) return slug;
    slug = `${root}-${i}`;
  }
  return `${root}-${Date.now()}`;
}

/** Create (no id) or update a product, syncing its variants. */
export async function saveProduct(admin: { id: string }, rawInput: unknown, id?: string, ip?: string) {
  const input = productSchema.parse(rawInput);
  const variantNames = [
    ...new Set(
      input.variants
        .split(/\r?\n|,/)
        .map((v) => cleanText(v))
        .filter(Boolean)
        .map((v) => v.slice(0, 80)),
    ),
  ];

  return db.$transaction(async (tx) => {
    const categoryName = cleanText(input.category);
    const category = await tx.productCategory.upsert({
      where: { name: categoryName },
      create: { name: categoryName, slug: slugify(categoryName) || `cat-${Date.now()}` },
      update: {},
    });

    const skuClash = await tx.product.findUnique({ where: { sku: input.sku } });
    if (skuClash && skuClash.id !== id) {
      throw new ServiceError(`Product code ${input.sku} is already used by "${skuClash.name}".`, "CONFLICT");
    }

    const common = {
      sku: input.sku,
      name: cleanText(input.name),
      categoryId: category.id,
      summary: cleanText(input.summary),
      description: cleanText(input.description, { multiline: true }),
      details: cleanText(input.details, { multiline: true }) || null,
      units: input.units.join(","),
      status: input.status,
      isFeatured: input.isFeatured,
    };

    let product;
    if (id) {
      const existing = await tx.product.findUnique({ where: { id } });
      if (!existing) throw new ServiceError("Product not found.", "NOT_FOUND");
      product = await tx.product.update({ where: { id }, data: common });
    } else {
      product = await tx.product.create({
        data: { ...common, slug: await uniqueSlug(tx, input.name) },
      });
    }

    // Sync variants: add new ones, re-activate returning ones, retire removed
    // ones (kept, inactive, if past requests reference them).
    const current = await tx.productVariant.findMany({ where: { productId: product.id } });
    for (const name of variantNames) {
      const found = current.find((v) => v.name === name);
      if (!found) await tx.productVariant.create({ data: { productId: product.id, name } });
      else if (!found.isActive) await tx.productVariant.update({ where: { id: found.id }, data: { isActive: true } });
    }
    for (const v of current.filter((v) => !variantNames.includes(v.name))) {
      const used = await tx.saleAuthorizationRequest.count({ where: { variantId: v.id } });
      if (used > 0) await tx.productVariant.update({ where: { id: v.id }, data: { isActive: false } });
      else await tx.productVariant.delete({ where: { id: v.id } });
    }

    await writeAudit(tx, {
      actorId: admin.id,
      action: id ? "product.update" : "product.create",
      entityType: "Product",
      entityId: product.id,
      metadata: { sku: product.sku, status: product.status },
      ip,
    });
    return product;
  });
}

export async function setProductStatus(admin: { id: string }, id: string, status: ProductStatus, ip?: string) {
  const res = await db.product.updateMany({ where: { id }, data: { status } });
  if (res.count !== 1) throw new ServiceError("Product not found.", "NOT_FOUND");
  await writeAudit(db, { actorId: admin.id, action: "product.set_status", entityType: "Product", entityId: id, metadata: { status }, ip });
}

export async function setProductImage(admin: { id: string }, id: string, input: { name: string; buffer: Buffer }) {
  const check = validateUpload(input, IMAGE_KINDS, 5 * 1024 * 1024);
  if (!check.ok) throw new ServiceError(check.error);
  const product = await db.product.findUnique({ where: { id } });
  if (!product) throw new ServiceError("Product not found.", "NOT_FOUND");
  const key = await storeFile("media", check.file);
  await db.product.update({ where: { id }, data: { imageKey: key, imageMime: check.file.mime } });
  await deleteStored(product.imageKey);
  await writeAudit(db, { actorId: admin.id, action: "product.set_image", entityType: "Product", entityId: id });
}

export async function removeProductImage(admin: { id: string }, id: string) {
  const product = await db.product.findUnique({ where: { id } });
  if (!product) throw new ServiceError("Product not found.", "NOT_FOUND");
  await db.product.update({ where: { id }, data: { imageKey: null, imageMime: null } });
  await deleteStored(product.imageKey);
  await writeAudit(db, { actorId: admin.id, action: "product.remove_image", entityType: "Product", entityId: id });
}
