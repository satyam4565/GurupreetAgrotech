import { NextResponse } from "next/server";
import { AuthError, ServiceError } from "@/lib/auth/guards";

export const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Uniform 404 used for "not yours" and "does not exist" alike. */
export const notFound = () => new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

export function errorResponse(err: unknown) {
  if (err instanceof AuthError) return json({ ok: false, error: err.message }, err.code === "UNAUTHENTICATED" ? 401 : 403);
  if (err instanceof ServiceError) {
    const status = err.code === "NOT_FOUND" ? 404 : err.code === "CONFLICT" || err.code === "INVALID_STATE" ? 409 : err.code === "LIMIT" ? 429 : 400;
    return json({ ok: false, error: err.message }, status);
  }
  console.error("[route error]", err);
  return json({ ok: false, error: "Something went wrong. Please try again." }, 500);
}

/** Headers for serving private files: never cached, never sniffed, sandboxed. */
export function privateFileHeaders(mime: string, disposition: string, size: number): HeadersInit {
  return {
    "Content-Type": mime,
    "Content-Length": String(size),
    "Content-Disposition": disposition,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
  };
}
