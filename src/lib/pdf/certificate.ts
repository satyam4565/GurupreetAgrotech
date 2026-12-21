import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import { ServiceError } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/dates";
import { formatInrPlain, formatNumberIndian } from "@/lib/money";
import { canIssueCertificate } from "@/lib/workflow";
import { getCompanyProfile, getSettings } from "@/lib/services/settings";
import { readStored } from "@/lib/storage/files";

const GREEN = rgb(0.086, 0.247, 0.157);
const LEAF = rgb(0.33, 0.55, 0.28);
const INK = rgb(0.13, 0.15, 0.14);
const MUTED = rgb(0.42, 0.45, 0.43);
const RULE = rgb(0.82, 0.85, 0.82);

/** pdf-lib's standard fonts only support WinAnsi; strip anything else. */
const safe = (s: string) => s.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?");

export function verificationUrl(authorizationNumber: string): string {
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${base}/verify?ref=${encodeURIComponent(authorizationNumber)}`;
}

function fit(text: string, font: PDFFont, size: number, maxWidth: number): string {
  let t = safe(text);
  if (font.widthOfTextAtSize(t, size) <= maxWidth) return t;
  while (t.length > 1 && font.widthOfTextAtSize(t + "...", size) > maxWidth) t = t.slice(0, -1);
  return t + "...";
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of safe(text).split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(test, size) <= maxWidth) line = test;
    else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Builds the authorization certificate PDF.
 *
 * Hard rule: a certificate exists ONLY for an APPROVED request. The status and
 * authorization number are re-read from the database here, so no caller can
 * obtain a certificate for a pending, rejected or draft request regardless of
 * what it passes in. Ownership checks happen in the route handler.
 */
export async function buildCertificate(requestId: string): Promise<{ bytes: Uint8Array; filename: string }> {
  const r = await db.saleAuthorizationRequest.findUnique({
    where: { id: requestId },
    include: {
      customer: { include: { customerProfile: true } },
      decidedBy: { select: { name: true } },
    },
  });
  if (!r) throw new ServiceError("Request not found.", "NOT_FOUND");
  if (!canIssueCertificate(r.status) || !r.authorizationNumber || !r.authorizationIssuedAt) {
    throw new ServiceError("An authorization certificate is available only for approved requests.", "INVALID_STATE");
  }

  const [company, settings] = await Promise.all([getCompanyProfile(), getSettings()]);

  const pdf = await PDFDocument.create();
  pdf.setTitle(`Authorization ${r.authorizationNumber}`);
  pdf.setAuthor(safe(company.name));
  pdf.setSubject("Product sale authorization certificate");
  pdf.setCreationDate(r.authorizationIssuedAt);

  const page = pdf.addPage([595.28, 841.89]); // A4 portrait
  const { width, height } = page.getSize();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const serif = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const M = 48;

  // Frame
  page.drawRectangle({ x: 24, y: 24, width: width - 48, height: height - 48, borderColor: GREEN, borderWidth: 2 });
  page.drawRectangle({ x: 30, y: 30, width: width - 60, height: height - 60, borderColor: LEAF, borderWidth: 0.6 });

  // Header band
  page.drawRectangle({ x: 30, y: height - 150, width: width - 60, height: 120, color: GREEN });

  let textLeft = M + 6;
  if (settings.logoKey && settings.logoMime) {
    try {
      const logoBytes = await readStored(settings.logoKey);
      const img = settings.logoMime === "image/png" ? await pdf.embedPng(logoBytes) : await pdf.embedJpg(logoBytes);
      const scale = Math.min(70 / img.width, 70 / img.height);
      page.drawImage(img, { x: M + 6, y: height - 125, width: img.width * scale, height: img.height * scale });
      textLeft = M + 6 + img.width * scale + 16;
    } catch {
      /* logo is optional — continue without it */
    }
  }
  const nameLines = wrap(company.name.toUpperCase(), bold, 15, width - textLeft - M - 6);
  nameLines.slice(0, 2).forEach((l, i) =>
    page.drawText(l, { x: textLeft, y: height - 78 - i * 19, size: 15, font: bold, color: rgb(1, 1, 1) }),
  );
  page.drawText("Product Sale Authorization Certificate", {
    x: textLeft,
    y: height - 78 - Math.min(nameLines.length, 2) * 19 - 4,
    size: 10.5,
    font: regular,
    color: rgb(0.85, 0.93, 0.85),
  });

  // Title + authorization number
  let y = height - 200;
  page.drawText("CERTIFICATE OF AUTHORIZATION", { x: M, y, size: 20, font: serif, color: GREEN });
  y -= 22;
  page.drawText("This certifies that the following sale has been reviewed and approved by the company.", {
    x: M, y, size: 9.5, font: regular, color: MUTED,
  });
  y -= 30;
  page.drawText("AUTHORIZATION NUMBER", { x: M, y, size: 8, font: bold, color: MUTED });
  page.drawText(r.authorizationNumber, { x: M, y: y - 20, size: 17, font: bold, color: INK });
  page.drawText("REQUEST ID", { x: width / 2 + 10, y, size: 8, font: bold, color: MUTED });
  page.drawText(r.reference, { x: width / 2 + 10, y: y - 20, size: 14, font: bold, color: INK });
  y -= 44;
  page.drawLine({ start: { x: M, y }, end: { x: width - M, y }, thickness: 0.7, color: RULE });

  const profile = r.customer.customerProfile;
  const approvedOn = formatDate(r.authorizationIssuedAt);
  const validity = r.authorizationValidUntil ? `Until ${formatDate(r.authorizationValidUntil)}` : "No expiry date set";

  const rows: [string, string][] = [
    ["Authorized customer / dealer", profile?.businessName || r.customer.name],
    ["Contact person", r.customer.name],
    ["Product", r.variantName ? `${r.productName} (${r.variantName})` : r.productName],
    ["Product code", r.productSku],
    ["Quantity", `${formatNumberIndian(r.quantity)} ${r.unit}`],
    ["Approved selling price (per unit)", formatInrPlain(r.unitPricePaise)],
    ["Approved total value", formatInrPlain(r.totalPaise)],
    ["Approval date", approvedOn],
    ["Validity", validity],
  ];

  y -= 26;
  const labelW = 200;
  for (const [label, value] of rows) {
    page.drawText(safe(label), { x: M, y, size: 9.5, font: regular, color: MUTED });
    page.drawText(fit(value, bold, 11, width - 2 * M - labelW), { x: M + labelW, y, size: 11, font: bold, color: INK });
    y -= 25;
    page.drawLine({ start: { x: M, y: y + 14 }, end: { x: width - M, y: y + 14 }, thickness: 0.4, color: RULE });
  }

  // QR code + signatory
  y -= 14;
  const url = verificationUrl(r.authorizationNumber);
  const qrPng = await QRCode.toBuffer(url, { margin: 1, width: 360, errorCorrectionLevel: "M", color: { dark: "#16402a", light: "#ffffff" } });
  const qr = await pdf.embedPng(qrPng);
  const qrSize = 118;
  page.drawImage(qr, { x: M, y: y - qrSize, width: qrSize, height: qrSize });
  page.drawText("Scan to verify", { x: M + 20, y: y - qrSize - 14, size: 9, font: bold, color: GREEN });
  wrap(`Or visit ${url.replace(/^https?:\/\//, "").split("?")[0]} and enter the authorization number.`, regular, 8, 170)
    .forEach((l, i) => page.drawText(l, { x: M, y: y - qrSize - 27 - i * 10, size: 8, font: regular, color: MUTED }));

  const sx = width - M - 210;
  page.drawLine({ start: { x: sx, y: y - 70 }, end: { x: width - M, y: y - 70 }, thickness: 0.8, color: INK });
  const signatory = settings.signatoryName || r.decidedBy?.name || "Authorized representative";
  page.drawText(fit(signatory, bold, 11, 210), { x: sx, y: y - 86, size: 11, font: bold, color: INK });
  page.drawText(fit(settings.signatoryTitle || "Authorized representative", regular, 9.5, 210), {
    x: sx, y: y - 100, size: 9.5, font: regular, color: MUTED,
  });
  page.drawText(safe(company.name), { x: sx, y: y - 113, size: 8.5, font: regular, color: MUTED });

  // Footer
  footer(page, regular, width, [
    "This certificate is valid only while its authorization number verifies as VALID on the company's verification page.",
    `Generated electronically on ${formatDateTime(new Date())}. No physical signature is required.`,
    ...(company.address ? [safe(company.address)] : []),
  ]);

  return { bytes: await pdf.save(), filename: `Authorization-${r.authorizationNumber}.pdf` };
}

function footer(page: PDFPage, font: PDFFont, width: number, lines: string[]) {
  let y = 70 + (lines.length - 1) * 11;
  for (const l of lines) {
    const w = font.widthOfTextAtSize(l, 7.5);
    page.drawText(l, { x: (width - w) / 2, y, size: 7.5, font, color: MUTED });
    y -= 11;
  }
}
