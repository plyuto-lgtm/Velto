import { getPhoto } from "@/server/repo/worker-app";
import { requireOwner } from "@/server/session";

// Photos are personal data: owner only, never cached by shared caches.
export async function GET(_req: Request, { params }: { params: Promise<{ photoId: string }> }) {
  const { companyId } = await requireOwner();
  const { photoId } = await params;
  const photo = await getPhoto(companyId, photoId);
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(photo.bytes), {
    headers: { "Content-Type": photo.mime, "Cache-Control": "private, max-age=3600" },
  });
}
