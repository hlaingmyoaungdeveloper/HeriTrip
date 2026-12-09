import type { Prisma } from "@prisma/client";
import { currentUser } from "@/lib/auth";
import Link from "next/link";
import { db } from "@/lib/db";
import { liveProduct, param, type Query } from "@/lib/catalog";
import { Intro, ProductCard, Empty } from "@/components/catalog";
import { Filters } from "@/components/search";
import { Text } from "@/components/language-provider";
export default async function Market({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const q = await searchParams,
    term = param(q, "q");
  const [shops, destinations, cats, user] = await Promise.all([
    db.shop.findMany({
      where: liveProduct.shop,
      select: { id: true, name: true, region: true },
    }),
    db.destination.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, name: true, region: true },
    }),
    db.product.findMany({
      where: liveProduct,
      distinct: ["category"],
      select: { category: true },
    }),
    currentUser(),
  ]);
  const savedIds = user
    ? new Set(
        (
          await db.productFavorite.findMany({
            where: { userId: user.id },
            select: { productId: true },
          })
        ).map((row) => row.productId),
      )
    : new Set<string>();
  const region = param(q, "region"),
    sort = param(q, "sort");
  const where: Prisma.ProductWhereInput = {
    ...liveProduct,
    category: param(q, "category") || undefined,
    shopId: param(q, "seller") || undefined,
    originId: param(q, "destination") || undefined,
    stock: param(q, "stock") === "yes" ? { gt: 0 } : undefined,
    AND: [
      {
        OR: [{ name: { contains: term } }, { description: { contains: term } }],
      },
      ...(region
        ? [
            {
              OR: [
                { origin: { status: "PUBLISHED" as const, region } },
                { originId: null, shop: { region } },
              ],
            },
          ]
        : []),
    ],
  };
  const pages = Math.max(1, Math.ceil((await db.product.count({ where })) / 9)),
    page = Math.min(
      pages,
      Math.max(1, Math.trunc(Number(param(q, "page"))) || 1),
    );
  const products = await db.product.findMany({
    where,
    include: {
      shop: { select: { name: true, demo: true } },
      origin: { select: { name: true, status: true } },
    },
    orderBy: [
      sort === "cheap"
        ? { price: "asc" }
        : sort === "expensive"
          ? { price: "desc" }
          : sort === "new"
            ? { createdAt: "desc" }
            : { name: sort === "reverse" ? "desc" : "asc" },
      { id: "asc" },
    ],
    skip: (page - 1) * 9,
    take: 9,
  });
  const href = (n: number) =>
    "?" +
    new URLSearchParams({
      ...Object.fromEntries(Object.keys(q).map((k) => [k, param(q, k)])),
      page: String(n),
    });
  return (
    <section className="wrap page">
      <Intro kicker={<Text id="market.kicker" />} title={<Text id="market.title" />}>
        <Text id="market.description" />
      </Intro>
      <Filters
        action="/marketplace"
        query={q}
        categories={cats.map((c) => c.category)}
        placeholder="Search handicrafts"
        regions={[
          ...new Set([
            ...destinations.map((d) => d.region),
            ...shops.flatMap((s) => (s.region ? [s.region] : [])),
          ]),
        ]}
      >
        <label>
          Destination
          <select name="destination" defaultValue={param(q, "destination")}>
            <option value="">All destinations</option>
            {destinations.map((d) => (
              <option value={d.id} key={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Seller
          <select name="seller" defaultValue={param(q, "seller")}>
            <option value="">All sellers</option>
            {shops.map((d) => (
              <option value={d.id} key={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Availability
          <select name="stock" defaultValue={param(q, "stock")}>
            <option value="">All products</option>
            <option value="yes">In stock</option>
          </select>
        </label>
      </Filters>
      {products.length ? (
        <div className="grid cards">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              signedIn={!!user}
              saved={savedIds.has(p.id)}
              product={{
                ...p,
                origin: p.origin?.status === "PUBLISHED" ? p.origin : null,
              }}
            />
          ))}
        </div>
      ) : (
        <Empty><Text id="market.empty" /></Empty>
      )}
      <nav className="pagination">
        {page > 1 && <Link href={href(page - 1)}><Text id="common.previous" /></Link>}<Text id="common.page" /> {page} <Text id="common.of" />{" "}
        {pages}
        {page < pages && <Link href={href(page + 1)}><Text id="common.next" /></Link>}
      </nav>
    </section>
  );
}
