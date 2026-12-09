import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { OrderList, summarySelect } from "@/components/order-list";
import { Intro } from "@/components/catalog";
export default async function Confirmation({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params,
    u = await pageUser("/orders"),
    batch = await db.checkout.findFirst({
      where: { id, userId: u.id },
      include: { orders: { select: summarySelect } },
    });
  if (!batch) notFound();
  return (
    <section className="wrap page narrow stack">
      <Intro title="Order confirmed">
        Your cash-on-delivery order has been placed. Follow each shop’s progress
        below.
      </Intro>
      <OrderList rows={batch.orders} />
      <Link className="text-link" href="/orders">
        All my orders
      </Link>
    </section>
  );
}
