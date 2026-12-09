import { pageUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Moderate } from "@/components/moderate";
import { Money } from "@/components/currency-provider";
export default async function Details({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await pageUser("/admin/accounts", "ADMIN");
  const u = await db.user.findUnique({
    where: { id },
    select: {
      name: true,
      email: true,
      role: true,
      active: true,
      orders: { orderBy: { createdAt: "desc" } },
      shop: {
        include: { products: true, orders: { orderBy: { createdAt: "desc" } } },
      },
    },
  });
  if (!u) notFound();
  return (
    <section className="wrap page stack">
      <h1>{u.name}</h1>
      <p>
        {u.email} · {u.role} · {u.active ? "Active" : "Suspended"}
      </p>
      {u.shop && (
        <article className="panel">
          <h2>{u.shop.name}</h2>
          <p>
            {u.shop.status} · {u.shop.contact}
          </p>
          <p>{u.shop.description}</p>
          {u.shop.status === "PENDING" && (
            <Moderate id={u.shop.id} kind="application" />
          )}
          <h3>Products</h3>
          {u.shop.products.map((p) => (
            <p key={p.id}>
              {p.name} · <Money amount={p.price} /> · {p.stock} in stock
            </p>
          ))}
        </article>
      )}
      {[
        ["Purchase history", u.orders],
        ...(u.shop ? [["Shop orders", u.shop.orders] as const] : []),
      ].map((entry) => {
        const [title, orders] = entry as [string, typeof u.orders];
        return (
          <article className="panel" key={title}>
            <h2>{title}</h2>
            {!orders.length && <p>No orders.</p>}
            {orders.map((o) => (
              <p key={o.id}>
                <Link href={"/admin/orders/" + o.id}>
                  {o.id} · {o.status} · <Money amount={o.total} />
                </Link>
              </p>
            ))}
          </article>
        );
      })}
    </section>
  );
}
