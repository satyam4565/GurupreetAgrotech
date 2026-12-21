/**
 * CSRF defence for state-changing route handlers (Server Actions are already
 * protected by Next.js's built-in Origin/Host comparison). A cross-site form
 * post carries a foreign Origin header; we reject it.
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
