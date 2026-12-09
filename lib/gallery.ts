import { z } from "zod";
const publicUrl = z
  .string()
  .url()
  .max(1800)
  .refine((v) => v.startsWith("https://"), "Use an HTTPS address.");
const photo = z.object({
  src: z.union([
    publicUrl,
    z
      .string()
      .regex(
        /^\/(?:photos\/[a-z]+\.jpg|crafts\/[a-z-]+\.jpg|api\/images\/[0-9a-f-]{36}\.webp)$/,
      ),
  ]),
  alt: z.string().trim().min(1).max(190),
  credit: z.string().trim().max(190).default(""),
  creditUrl: z.union([publicUrl, z.literal("")]).default(""),
});
export type GalleryPhoto = z.infer<typeof photo>;
const photos = z.array(photo).max(6);
export const galleryInput = z.preprocess((v) => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
}, photos.optional());
export function galleryPhotos(data: unknown): GalleryPhoto[] {
  const result = photos.safeParse(data);
  return result.success ? result.data : [];
}
