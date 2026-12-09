import path from "node:path";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { Problem } from "./errors";
export const uploadRoot = () =>
  path.resolve(process.env.UPLOAD_DIR || ".local/uploads");
export async function storeImage(bytes: Buffer) {
  let image: Buffer;
  try {
    const input = sharp(bytes, {
      limitInputPixels: 20000000,
      failOn: "warning",
    });
    const meta = await input.metadata();
    if (!["jpeg", "png", "webp"].includes(meta.format || "")) throw Error();
    image = await input
      .rotate()
      .resize({
        width: 1600,
        height: 1600,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 83 })
      .toBuffer();
  } catch {
    throw new Problem(
      422,
      "Choose a valid JPEG, PNG or WebP image under 20 megapixels.",
    );
  }
  const key = randomUUID() + ".webp";
  if (process.env.UPLOAD_DRIVER === "s3") {
    const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");
    const base = process.env.S3_PUBLIC_BASE_URL,
      bucket = process.env.S3_BUCKET;
    if (!base?.startsWith("https://") || !bucket)
      throw new Problem(503, "Image storage is not configured.");
    const s3 = new S3Client({
      region: process.env.S3_REGION || "us-east-1",
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: !!process.env.S3_ENDPOINT,
    });
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: image,
        ContentType: "image/webp",
      }),
    );
    return base.replace(/\/$/, "") + "/" + key;
  }
  await mkdir(uploadRoot(), { recursive: true });
  await writeFile(path.join(uploadRoot(), key), image, { flag: "wx" });
  return "/api/images/" + key;
}
