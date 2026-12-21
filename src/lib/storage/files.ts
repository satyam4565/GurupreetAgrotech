import { randomBytes } from "node:crypto";
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Private file storage.
 *
 * Files live in PRIVATE_UPLOAD_DIR, which must be OUTSIDE the public/
 * directory. They are only ever read back through authenticated route
 * handlers that check ownership first; there is never a public URL.
 * Stored names are random, so keys cannot be guessed, and the original name
 * is kept only as metadata.
 */

export type FileKind = "pdf" | "jpeg" | "png" | "docx" | "doc";

const SIGNATURES: { kind: FileKind; mime: string; exts: string[]; test: (b: Buffer) => boolean }[] = [
  {
    kind: "pdf",
    mime: "application/pdf",
    exts: [".pdf"],
    test: (b) => b.subarray(0, 5).toString("latin1") === "%PDF-",
  },
  {
    kind: "jpeg",
    mime: "image/jpeg",
    exts: [".jpg", ".jpeg"],
    test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    kind: "png",
    mime: "image/png",
    exts: [".png"],
    test: (b) =>
      b.length >= 8 &&
      b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    kind: "docx",
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    exts: [".docx"],
    test: (b) => b[0] === 0x50 && b[1] === 0x4b && (b[2] === 0x03 || b[2] === 0x05),
  },
  {
    kind: "doc",
    mime: "application/msword",
    exts: [".doc"],
    test: (b) =>
      b.length >= 8 &&
      b.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])),
  },
];

export const DOCUMENT_KINDS: FileKind[] = ["pdf", "jpeg", "png"];
export const RESUME_KINDS: FileKind[] = ["pdf", "docx", "doc"];
export const IMAGE_KINDS: FileKind[] = ["jpeg", "png"];

export function maxUploadBytes(): number {
  const mb = Number(process.env.MAX_UPLOAD_MB ?? "8");
  return Math.max(1, Number.isFinite(mb) ? mb : 8) * 1024 * 1024;
}

export function uploadRoot(): string {
  return path.resolve(process.cwd(), process.env.PRIVATE_UPLOAD_DIR ?? "./storage/private");
}

/** Identifies a file by its magic bytes, ignoring what the browser claimed. */
export function detectKind(buffer: Buffer): (typeof SIGNATURES)[number] | null {
  return SIGNATURES.find((s) => s.test(buffer)) ?? null;
}

/** Display-safe original file name (no path, no control characters). */
export function safeDisplayName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "file";
  // eslint-disable-next-line no-control-regex
  const cleaned = base.replace(/[\u0000-\u001F\u007F"<>|:*?]/g, "").trim();
  return (cleaned || "file").slice(0, 120);
}

export type ValidatedUpload = {
  buffer: Buffer;
  mime: string;
  ext: string;
  size: number;
  originalName: string;
  sha256: string;
};

export type UploadCheck =
  | { ok: true; file: ValidatedUpload }
  | { ok: false; error: string };

/**
 * Validates size, extension and magic bytes. A file renamed to .pdf but whose
 * contents are something else is rejected.
 */
export function validateUpload(
  input: { name: string; buffer: Buffer },
  allowed: FileKind[],
  maxBytes = maxUploadBytes(),
): UploadCheck {
  const { buffer } = input;
  const originalName = safeDisplayName(input.name);
  if (buffer.length === 0) return { ok: false, error: `"${originalName}" is empty.` };
  if (buffer.length > maxBytes) {
    return {
      ok: false,
      error: `"${originalName}" is larger than the ${Math.round(maxBytes / 1024 / 1024)} MB limit.`,
    };
  }
  const sig = detectKind(buffer);
  if (!sig || !allowed.includes(sig.kind)) {
    return {
      ok: false,
      error: `"${originalName}" is not an allowed file type. Allowed: ${allowed
        .map((k) => k.toUpperCase())
        .join(", ")}.`,
    };
  }
  const ext = path.extname(originalName).toLowerCase();
  if (!sig.exts.includes(ext)) {
    return {
      ok: false,
      error: `"${originalName}" has an extension that does not match its contents.`,
    };
  }
  return {
    ok: true,
    file: {
      buffer,
      mime: sig.mime,
      ext: sig.exts[0],
      size: buffer.length,
      originalName,
      sha256: createHash("sha256").update(buffer).digest("hex"),
    },
  };
}

const KEY_RE = /^[a-z]{3,12}\/[a-f0-9]{48}\.[a-z0-9]{2,5}$/;

/** Maps a storage key to an absolute path, refusing anything outside the root. */
export function resolveKey(key: string): string {
  if (!KEY_RE.test(key)) throw new Error("Invalid storage key");
  const root = uploadRoot();
  const full = path.resolve(root, key);
  if (!full.startsWith(root + path.sep)) throw new Error("Path traversal blocked");
  return full;
}

export async function storeFile(
  scope: "attachments" | "resumes" | "media",
  file: Pick<ValidatedUpload, "buffer" | "ext">,
): Promise<string> {
  const key = `${scope}/${randomBytes(24).toString("hex")}${file.ext}`;
  const full = resolveKey(key);
  await mkdir(path.dirname(full), { recursive: true, mode: 0o700 });
  await writeFile(full, file.buffer, { mode: 0o600, flag: "wx" });
  return key;
}

export async function readStored(key: string): Promise<Buffer> {
  return readFile(resolveKey(key));
}

export async function deleteStored(key: string | null | undefined): Promise<void> {
  if (!key) return;
  try {
    await rm(resolveKey(key), { force: true });
  } catch {
    /* already gone or invalid — nothing to clean up */
  }
}

/** RFC 6266-safe Content-Disposition value. */
export function contentDisposition(kind: "inline" | "attachment", filename: string): string {
  const ascii = filename.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}
