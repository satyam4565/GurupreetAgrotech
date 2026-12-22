import { getProductImage } from "@/lib/services/products";
import { readStored } from "@/lib/storage/files";
import { notFound } from "@/lib/http";

export const runtime = "nodejs";

/** Product photos are public marketing images, served only for ACTIVE products. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getProductImage(id);
  if (!p?.imageKey) return notFound();
  try {
    const bytes = await readStored(p.imageKey);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": p.imageMime ?? "image/jpeg",
        "Content-Length": String(bytes.length),
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return notFound();
  }
}
