import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { liveProduct } from "@/lib/catalog";
import { Intro, ProductCard, Empty } from "@/components/catalog";
import { optimizedImageSource } from "@/lib/images";
export default async function Shop({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params,
    shop = await db.shop.findFirst({
      where: {
        id,
        status: "APPROVED",
        owner: { active: true, role: "SELLER" },
      },
    });
  if (!shop) notFound();
  const [viewer, products] = await Promise.all([
    currentUser(),
    db.product.findMany({
      where: { ...liveProduct, shopId: id },
      include: { origin: { select: { name: true, status: true } } },
    }),
  ]);
  const savedIds = viewer
    ? new Set(
        (
          await db.productFavorite.findMany({
            where: { userId: viewer.id },
            select: { productId: true },
          })
        ).map((row) => row.productId),
      )
    : new Set<string>();
  return (
    <section className="wrap page">
      {shop.logo && (
        <img
          className="shop-logo"
          alt={shop.name + " logo"}
          src={optimizedImageSource(shop.logo)}
        />
      )}
      {shop.image && (
        <div className="detail-image">
          <img src={optimizedImageSource(shop.image)} alt={shop.name} />
        </div>
      )}
      <Intro
        kicker={shop.demo ? "Demo shop" : "Local workshop"}
        title={shop.name}
      >
        {shop.description}
      </Intro>
      <p>
        {[shop.address, shop.destination, shop.region]
          .filter(Boolean)
          .join(", ")}
      </p>
      {shop.latitude !== null && shop.longitude !== null && (
        <Link className="text-link" href={"/map/shop/" + id}>
          View map
        </Link>
      )}
      {products.length ? (
        <div className="grid cards">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              signedIn={!!viewer}
              saved={savedIds.has(p.id)}
              product={{
                ...p,
                shop,
                origin: p.origin?.status === "PUBLISHED" ? p.origin : null,
              }}
            />
          ))}
        </div>
      ) : (
        <Empty>No listings are available yet.</Empty>
      )}
    </section>
  );
}
