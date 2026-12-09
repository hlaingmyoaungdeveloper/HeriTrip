import { z } from "zod";
import { galleryInput } from "./gallery";
const short = z.string().trim().min(1).max(160);
const prose = z.string().trim().min(5).max(4000);
export const identifier = z.string().min(1).max(100);
const https = z
  .string()
  .url()
  .max(1800)
  .refine((v) => v.startsWith("https://"), "Use an HTTPS address.");
export const shopFields = z.object({
  name: short,
  address: z.string().trim().max(300).optional(),
  logo: z
    .union([
      https,
      z.string().regex(/^\/api\/images\/[a-f0-9-]{36}\.webp$/),
      z.literal(""),
    ])
    .optional(),
  businessCategory: z.string().trim().max(120).optional(),
  region: z.string().trim().max(120).optional(),
  destination: z.string().trim().max(160).optional(),
  image: z
    .union([
      https,
      z.string().regex(/^\/api\/images\/[a-f0-9-]{36}\.webp$/),
      z.literal(""),
    ])
    .optional(),
  latitude: z
    .preprocess(
      (v) => (v === "" ? null : v),
      z.coerce.number().min(-90).max(90).nullable(),
    )
    .optional(),
  longitude: z
    .preprocess(
      (v) => (v === "" ? null : v),
      z.coerce.number().min(-180).max(180).nullable(),
    )
    .optional(),
  contact: z.string().trim().min(4).max(190),
  description: prose,
});
export const productFields = z.object({
  originId: z
    .string()
    .max(100)
    .transform((v) => v || null)
    .optional(),
  gallery: galleryInput,
  name: short,
  description: prose,
  category: short,
  price: z.coerce.number().int().min(1).max(100000000),
  stock: z.coerce.number().int().min(0).max(1000000),
  image: z
    .union([
      https,
      z
        .string()
        .regex(/^\/crafts\/(lacquer-bowl|cotton-scarf|bamboo-basket)\.jpg$/),
      z.string().regex(/^\/api\/images\/[a-f0-9-]{36}\.webp$/),
      z.literal(""),
    ])
    .optional(),
  status: z.enum(["DRAFT", "PENDING", "ARCHIVED"]),
});
const coord = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v == null ? null : Number(v)),
    z.number().min(min).max(max).nullable(),
  );
export const destinationFields = z
  .object({
    gallery: galleryInput.refine(
      (rows) => !rows || rows.every((p) => p.credit && p.creditUrl),
      "Credit each destination photo and link its license.",
    ),
    name: short,
    slug: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(140),
    region: short,
    category: short,
    summary: prose,
    history: prose,
    culture: prose,
    source: https,
    image: z
      .union([
        https,
        z.string().regex(/^\/api\/images\/[a-f0-9-]{36}\.webp$/),
        z.string().regex(/^\/photos\/[a-z]+\.jpg$/),
        z.literal(""),
      ])
      .optional(),
    alt: z.string().max(190).optional(),
    credit: z.string().max(190).optional(),
    creditUrl: z.union([https, z.literal("")]).optional(),
    latitude: coord(-90, 90),
    longitude: coord(-180, 180),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  })
  .refine(
    (v) => !v.image || (v.alt && v.credit && v.creditUrl),
    "Include alt text, a photo credit and its license source.",
  )
  .refine(
    (v) => (v.latitude === null) === (v.longitude === null),
    "Enter both coordinates.",
  );
export const delivery = z.object({
  recipient: short,
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+() -]{6,30}$/, "Enter a contact number."),
  address: z.string().trim().min(8).max(1000),
  key: z.string().uuid(),
  quote: z.string().length(64),
});
