import { readFile } from "node:fs/promises";
import path from "node:path";
import { uploadRoot } from "@/lib/storage";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const { key } = await params;
  if (!/^[a-f0-9-]{36}\.webp$/.test(key))
    return new Response(null, { status: 404 });
  try {
    return new Response(
      new Uint8Array(await readFile(path.join(uploadRoot(), key))),
      {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "public, max-age=31536000, immutable",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  } catch {
    return new Response(null, { status: 404 });
  }
}
