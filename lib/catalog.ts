import { db } from "./db";
import type { Prisma } from "@prisma/client";

export const liveProduct = {
  status: "APPROVED",
  shop: { status: "APPROVED", owner: { active: true, role: "SELLER" } },
} satisfies Prisma.ProductWhereInput;
export type Query = Record<string, string | string[] | undefined>;
export function param(query: Query, key: string) {
  const value = query[key];
  return typeof value === "string" ? value.slice(0, 200) : "";
}
export const mmk = (n: number | string | { toString(): string }) =>
  new Intl.NumberFormat("en-US").format(Number(n)) + " MMK";
export async function places(query: Query) {
  const term = param(query, "q"),
    region = param(query, "region"),
    category = param(query, "category");
  const where: Prisma.DestinationWhereInput = {
    status: "PUBLISHED",
    region: region || undefined,
    category: category || undefined,
    OR: [{ name: { contains: term } }, { summary: { contains: term } }],
  };
  const count = await db.destination.count({ where });
  const pages = Math.max(1, Math.ceil(count / 9));
  const page = Math.min(
    pages,
    Math.max(1, Math.floor(Number(param(query, "page"))) || 1),
  );
  const rows = await db.destination.findMany({
    where,
    orderBy: { id: "asc" },
    skip: (page - 1) * 9,
    take: 9,
  });
  return { rows, count, page, pages };
}
