import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { liveProduct, mmk } from "@/lib/catalog";
import { Intro } from "@/components/catalog";
import { ProductPhotos } from "@/components/product-photos";
import { ProductAddButton } from "@/components/product-add-button";
import { BackButton } from "@/components/back-button";

export default async function Product({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params,
    [p, u] = await Promise.all([
      db.product.findFirst({
        where: { id, ...liveProduct },
        include: { shop: { select: { id: true, name: true, demo: true } } },
      }),
      currentUser(),
    ]);
  if (!p) notFound();
  return (
    <article className="wrap page stack">
      <BackButton fallback="/marketplace" />
      <div className="split">
        <ProductPhotos product={p} />
        <div className="stack">
          <Intro kicker={p.category} title={p.name} />
          <Link className="text-link" href={"/shops/" + p.shopId}>
            {p.shop.demo ? "Demo shop · " : ""}
            {p.shop.name}
          </Link>
          <p>{p.description}</p>
          <b className="total">{mmk(p.price)}</b>
          <p>{p.stock ? p.stock + " available" : "Sold out"}</p>
          {p.stock > 0 &&
            (u ? (
              <ProductAddButton
                product={{
                  id: p.id,
                  name: p.name,
                  price: p.price,
                  image: p.image,
                  stock: p.stock,
                  shop: { name: p.shop.name },
                }}
              />
            ) : (
              <Link
                className="button"
                href={"/sign-in?next=/marketplace/" + id}
              >
                Sign in to shop
              </Link>
            ))}
          <Link className="text-link" href="/cart">
            View cart
          </Link>
        </div>
      </div>
    </article>
  );
}
