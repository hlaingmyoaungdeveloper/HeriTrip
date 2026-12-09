import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { OrderList, summarySelect } from "@/components/order-list";
import { Intro } from "@/components/catalog";
export default async function Orders() {
  const u = await pageUser("/seller/orders", "SELLER"),
    orders = await db.order.findMany({
      where: { shop: { ownerId: u.id, status: "APPROVED" } },
      select: summarySelect,
      orderBy: { createdAt: "desc" },
    });
  return (
    <section className="wrap page narrow">
      <Intro kicker="Seller dashboard" title="Shop orders" />
      <OrderList rows={orders} base="/seller/orders" />
    </section>
  );
}
