import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { OrderList, summarySelect } from "@/components/order-list";
import { Intro } from "@/components/catalog";
import type { Query } from "@/lib/catalog";
import type { OrderStatus } from "@prisma/client";
import Link from "next/link";
export default async function Orders({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const q = await searchParams;
  const status = typeof q.status === "string" ? q.status : "";
  const allowed = new Set(["PENDING","CONFIRMED","PROCESSING","SHIPPED","DELIVERED","CANCELLED"]);
  const u = await pageUser("/orders"),
    orders = await db.order.findMany({
      where: {
        userId: u.id,
        status: allowed.has(status) ? (status as OrderStatus) : undefined,
      },
      select: summarySelect,
      orderBy: { createdAt: "desc" },
    });
  return (
    <section className="wrap page narrow">
      <Intro kicker="Your purchases" title="My orders" />
      <nav className="order-status-filter" aria-label="Filter orders by status">
        <Link className={!status ? "active" : ""} href="/orders">All</Link>
        {["PENDING","CONFIRMED","PROCESSING","SHIPPED","DELIVERED","CANCELLED"].map((value) => (
          <Link key={value} className={status === value ? "active" : ""} href={`/orders?status=${value}`}>
            {value[0] + value.slice(1).toLowerCase()}
          </Link>
        ))}
      </nav>
      <OrderList rows={orders} />
    </section>
  );
}
