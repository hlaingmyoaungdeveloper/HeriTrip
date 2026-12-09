import { requireUser } from "@/lib/auth";
import { failure, Problem } from "@/lib/errors";
import { limit } from "@/lib/rate";
import { storeImage } from "@/lib/storage";
export async function POST(req: Request) {
  try {
    const u = await requireUser();
    if (u.role === "TOURIST")
      throw new Problem(403, "Management access required.");
    const origin = req.headers.get("origin");
    if (
      origin &&
      origin !== new URL(process.env.NEXTAUTH_URL || req.url).origin
    )
      throw new Problem(403, "Request origin is not allowed.");
    await limit("upload", u.id, 30);
    const reader = req.body?.getReader();
    if (!reader) throw new Problem(400, "Image required.");
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 5 * 1024 * 1024) {
        await reader.cancel();
        throw new Problem(413, "Image exceeds 5 MB.");
      }
      chunks.push(value);
    }
    return Response.json({ url: await storeImage(Buffer.concat(chunks)) });
  } catch (e) {
    return failure(e);
  }
}
