/**
 * LOCAL DEMO DATA ONLY.
 *
 * Creates clearly-labelled demo accounts, catalogue items, job postings and
 * authorization requests in every status, so every screen has something to
 * show. All demo products carry the code prefix "DEMO-" and say "(demo)" in
 * their names; none of the descriptions are real product specifications.
 * Refuses to run when NODE_ENV=production.
 *
 * Idempotent: re-running does nothing once demo data exists.
 */
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { loadEnv } from "./load-env";

loadEnv();

async function samplePdf(title: string, lines: string[]): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([420, 300]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  page.drawText(title, { x: 30, y: 255, size: 16, font, color: rgb(0.1, 0.25, 0.15) });
  lines.forEach((l, i) => page.drawText(l, { x: 30, y: 225 - i * 18, size: 10, font }));
  page.drawText("DEMO DOCUMENT - not a real invoice", { x: 30, y: 30, size: 9, font, color: rgb(0.6, 0.1, 0.1) });
  return Buffer.from(await pdf.save());
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to seed demo data in production.");
    process.exit(1);
  }
  const { db } = await import("../src/lib/db");
  const { hashPassword } = await import("../src/lib/auth/password");
  const { saveDraft, addAttachment, submitRequest, decideRequest } = await import("../src/lib/services/requests");
  const { validateUpload, DOCUMENT_KINDS } = await import("../src/lib/storage/files");
  const { getSettings } = await import("../src/lib/services/settings");
  const { slugify } = await import("../src/lib/utils");
  const { todayIst, toIstDateString, addDays } = await import("../src/lib/dates");

  if ((await db.user.count({ where: { email: { endsWith: "@demo.gurupreet.test" } } })) > 0) {
    console.log("Demo data already present. Run `npm run db:reset && npm run db:seed` for a fresh start.");
    await db.$disconnect();
    return;
  }

  const password = process.env.SEED_DEMO_PASSWORD || "Demo@Password123";
  const passwordHash = await hashPassword(password);
  await getSettings();
  await db.companySettings.update({
    where: { id: "singleton" },
    data: { signatoryName: "Authorized Signatory (demo)", signatoryTitle: "Director (demo)" },
  });

  // ── accounts ──
  const admin = await db.user.create({
    data: { email: "admin@demo.gurupreet.test", name: "Demo Admin", role: "ADMIN", passwordHash },
  });
  const mk = (n: number, name: string, business: string, type: string, city: string, state: string, gstin: string | null) =>
    db.user.create({
      data: {
        email: `customer${n}@demo.gurupreet.test`,
        name,
        passwordHash,
        role: "CUSTOMER",
        customerProfile: {
          create: {
            phone: `+9198000000${String(n).padStart(2, "0")}`,
            businessName: business,
            businessType: type,
            gstin,
            address: `Demo address ${n}, Main Road`,
            city,
            state,
            pincode: "110001",
          },
        },
      },
    });
  const c1 = await mk(1, "Demo Customer One", "Demo Agro Traders", "Dealer", "Ludhiana", "Punjab", "03ABCDE1234F1Z5");
  const c2 = await mk(2, "Demo Customer Two", "Demo Kisan Seva Kendra", "Agri input shop", "Karnal", "Haryana", null);
  const c3 = await mk(3, "Demo Customer Three", "Demo Farmers Cooperative", "Cooperative society", "Indore", "Madhya Pradesh", null);

  // ── catalogue (generic demo items — NOT real product data) ──
  const cats = {
    fert: await db.productCategory.create({ data: { name: "Fertilisers (demo)", slug: "fertilisers-demo" } }),
    seed: await db.productCategory.create({ data: { name: "Seeds (demo)", slug: "seeds-demo" } }),
    prot: await db.productCategory.create({ data: { name: "Crop protection (demo)", slug: "crop-protection-demo" } }),
  };
  const productSpecs = [
    { sku: "DEMO-FERT-001", name: "Demo Organic Fertiliser (demo)", cat: cats.fert.id, units: "kg,bag", featured: true, variants: ["25 kg bag", "50 kg bag"] },
    { sku: "DEMO-FERT-002", name: "Demo Soil Conditioner (demo)", cat: cats.fert.id, units: "kg,bag", featured: true, variants: [] },
    { sku: "DEMO-SEED-001", name: "Demo Hybrid Seed (demo)", cat: cats.seed.id, units: "kg,packet", featured: true, variants: ["1 kg packet", "5 kg packet"] },
    { sku: "DEMO-PROT-001", name: "Demo Crop Protection Liquid (demo)", cat: cats.prot.id, units: "litre,bottle", featured: true, variants: [] },
    { sku: "DEMO-SEED-002", name: "Demo Vegetable Seed Pack (demo)", cat: cats.seed.id, units: "packet,box", featured: false, variants: [] },
  ];
  const products: Awaited<ReturnType<typeof db.product.create>>[] = [];
  for (const p of productSpecs) {
    products.push(
      await db.product.create({
        data: {
          sku: p.sku,
          name: p.name,
          slug: slugify(p.name),
          categoryId: p.cat,
          summary: "Demonstration catalogue item. Replace with real product information.",
          description:
            "This is a placeholder product created by the demo seed so that screens can be tested. It carries no real specifications, claims or approvals. Replace or archive it from Admin > Products.",
          details: "No product specifications have been supplied by the company yet.",
          units: p.units,
          isFeatured: p.featured,
          variants: { create: p.variants.map((name) => ({ name })) },
        },
      }),
    );
  }
  await db.product.create({
    data: {
      sku: "DEMO-OLD-001", name: "Demo Discontinued Item (demo)", slug: "demo-discontinued-item", categoryId: cats.fert.id,
      summary: "Archived demo item (should not appear publicly).", description: "Archived demo item.", status: "ARCHIVED",
    },
  });

  // ── jobs ──
  await db.jobPosting.createMany({
    data: [
      { slug: "demo-sales-executive", title: "Sales Executive (demo posting)", department: "Sales", location: "To be confirmed", employmentType: "FULL_TIME", description: "Demo job posting created by the seed script. Replace with a real vacancy.", requirements: "Demo requirements.", createdById: admin.id },
      { slug: "demo-accounts-intern", title: "Accounts Intern (demo posting)", department: "Finance", location: "To be confirmed", employmentType: "INTERNSHIP", description: "Demo job posting created by the seed script.", createdById: admin.id },
      { slug: "demo-closed-role", title: "Closed Role (demo posting)", location: "To be confirmed", employmentType: "CONTRACT", description: "A closed demo posting (hidden publicly).", status: "CLOSED", createdById: admin.id },
    ],
  });
  await db.contactMessage.create({
    data: { name: "Demo Visitor", email: "visitor@demo.gurupreet.test", subject: "Demo enquiry", message: "This is a demo contact message created by the seed script." },
  });

  // ── requests, created through the REAL workflow services ──
  const actorOf = (u: { id: string; name: string }) => ({ id: u.id, name: u.name, ip: "seed" });
  const date = (n: number) => toIstDateString(addDays(new Date(), n));

  async function makeRequest(
    customer: { id: string; name: string },
    product: (typeof products)[number],
    o: { qty: string; price: string; buyer: string; tax?: string; stage: "DRAFT" | "PENDING" | "INFO" | "APPROVED" | "REJECTED" },
  ) {
    const a = actorOf(customer);
    const { id } = await saveDraft(a, {
      productId: product.id, variantId: "", batchNumber: "DEMO-B1", quantity: o.qty, unit: product.units.split(",")[0],
      unitPrice: o.price, taxRate: o.tax ?? "500", buyerName: o.buyer, buyerPhone: "9876543210", buyerEmail: "",
      saleLocation: "Demo Mandi, District", expectedSaleDate: date(7), remarks: "Demo request created by seed.", billNumber: "DEMO-INV-1", billDate: todayIst(),
    });
    if (o.stage === "DRAFT") return id;
    const pdf = await samplePdf("Demo quotation", [`Product: ${product.name}`, `Quantity: ${o.qty}`, `Buyer: ${o.buyer}`]);
    const check = validateUpload({ name: "demo-quotation.pdf", buffer: pdf }, DOCUMENT_KINDS);
    if (!check.ok) throw new Error(check.error);
    await addAttachment(a, id, "QUOTATION", check.file);
    await submitRequest(a, id, true);
    const adm = actorOf(admin);
    if (o.stage === "APPROVED") await decideRequest(adm, id, { type: "APPROVE", comment: "Demo approval." });
    if (o.stage === "REJECTED") await decideRequest(adm, id, { type: "REJECT", reason: "Demo rejection: quoted price is below the permitted range." });
    if (o.stage === "INFO") await decideRequest(adm, id, { type: "REQUEST_INFO", message: "Demo: please attach the buyer's purchase order." });
    return id;
  }

  await makeRequest(c1, products[0], { qty: "200", price: "850.50", buyer: "Demo Buyer A", stage: "APPROVED" });
  await makeRequest(c1, products[2], { qty: "50", price: "1200", buyer: "Demo Buyer B", tax: "0", stage: "PENDING" });
  await makeRequest(c1, products[3], { qty: "30", price: "640", buyer: "Demo Buyer C", stage: "REJECTED" });
  await makeRequest(c1, products[1], { qty: "10", price: "400", buyer: "Demo Buyer D", stage: "DRAFT" });
  await makeRequest(c2, products[0], { qty: "120", price: "900", buyer: "Demo Buyer E", stage: "PENDING" });
  await makeRequest(c2, products[4], { qty: "75", price: "95.25", buyer: "Demo Buyer F", tax: "1200", stage: "INFO" });
  await makeRequest(c2, products[2], { qty: "15", price: "1500", buyer: "Demo Buyer G", tax: "0", stage: "APPROVED" });
  await makeRequest(c3, products[3], { qty: "60", price: "700", buyer: "Demo Buyer H", stage: "PENDING" });

  console.log(`
Demo data created.

  Admin     admin@demo.gurupreet.test
  Customers customer1@demo.gurupreet.test, customer2@..., customer3@...
  Password  ${password}

These are DEMO accounts for local testing only. Never use them in production.`);
  await db.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
