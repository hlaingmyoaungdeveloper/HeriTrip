import { pageUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Intro, PlaceCard, Empty, ProductCard } from "@/components/catalog";
import Link from "next/link";
export default async function Saved() {
  const user = await pageUser("/saved");
  const [rows, productRows] = await Promise.all([
    db.destination.findMany({
      where: { status: "PUBLISHED", favorites: { some: { userId: user.id } } },
    }),
    db.product.findMany({
      where: {
        status: "APPROVED",
        shop: { status: "APPROVED", owner: { active: true, role: "SELLER" } },
        favorites: { some: { userId: user.id } },
      },
      include: {
        shop: { select: { name: true, demo: true } },
        origin: { select: { name: true, status: true } },
      },
    }),
  ]);
  return (
    <section className="wrap page">
      <Intro title="Saved places & products" />
      {rows.length ? (
        <div className="grid cards">
          {rows.map((p) => (
            <PlaceCard key={p.id} place={p} />
          ))}
        </div>
      ) : productRows.length === 0 ? (
        <Empty>
          Your saved places and products will appear here.{" "}
          <Link className="text-link" href="/explore">
            Explore destinations
          </Link>
        </Empty>
      ) : null}
      {productRows.length > 0 && (
        <>
          <h2 className="saved-section-heading">Saved products</h2>
          <div className="grid cards">
            {productRows.map((product) => (
              <ProductCard
                key={product.id}
                signedIn
                saved
                product={{
                  ...product,
                  origin:
                    product.origin?.status === "PUBLISHED" ? product.origin : null,
                }}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
