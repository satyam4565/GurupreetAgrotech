import { getSettings } from "@/lib/services/settings";
import { readStored } from "@/lib/storage/files";
import { notFound } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  const s = await getSettings();
  if (!s.logoKey) return notFound();
  try {
    const bytes = await readStored(s.logoKey);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": s.logoMime ?? "image/png",
        "Content-Length": String(bytes.length),
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return notFound();
  }
}
