import { requirePublicationMedia } from "@/lib/social/media";
import { publicationImageUrl } from "@/lib/data/images";

export async function GET(request: Request, context: { params: Promise<{ publicationId: string }> }) {
  const media = await requirePublicationMedia(request, context.params);
  if (!media) return new Response("Not found", { status: 404 });
  try {
    const response = await fetch(publicationImageUrl(media), { signal: AbortSignal.timeout(15_000), redirect: "error", cache: "no-store" });
    if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) return new Response("Media unavailable", { status: 502 });
    return new Response(response.body, { headers: { "Content-Type": response.headers.get("content-type")!, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" } });
  } catch { return new Response("Media unavailable", { status: 502 }); }
}
