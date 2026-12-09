import { OrderStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro } from "@/components/catalog";
import { OrderList, summarySelect } from "@/components/order-list";
import { param, type Query } from "@/lib/catalog";
import { SearchBar } from "@/components/search-bar";
function day(v: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v))
    ? new Date(v + "T00:00:00Z")
    : undefined;
}
export default async function Orders({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  await pageUser("/admin/orders", "ADMIN");
  const q = await searchParams,
    status = param(q, "status"),
    from = day(param(q, "from")),
    until = day(param(q, "until"));
  if (until) until.setUTCDate(until.getUTCDate() + 1);
  const [shops, rows] = await Promise.all([
    db.shop.findMany({ select: { id: true, name: true } }),
    db.order.findMany({
      where: {
        OR: [
          { id: { contains: param(q, "q") } },
          { shop: { name: { contains: param(q, "q") } } },
        ],
        shopId: param(q, "shop") || undefined,
        status: Object.values(OrderStatus).includes(status as OrderStatus)
          ? (status as OrderStatus)
          : undefined,
        createdAt: { gte: from, lt: until },
      },
      select: summarySelect,
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return (
    <section className="wrap page">
      <Intro title="Platform orders" />
      <SearchBar
        key={JSON.stringify(q)}
        action="/admin/orders"
        label="Search orders"
        placeholder="Order ID or seller"
        defaultValue={param(q, "q")}
        showClear={param(q, "searchApplied") === "1"}
      >
        <label>
          Seller
          <select name="shop" defaultValue={param(q, "shop")}>
            <option value="">All shops</option>
            {shops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={status}>
            <option value="">All statuses</option>
            {Object.values(OrderStatus).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          From (UTC)
          <input type="date" name="from" defaultValue={param(q, "from")} />
        </label>
        <label>
          Through (UTC)
          <input type="date" name="until" defaultValue={param(q, "until")} />
        </label>
      </SearchBar>
      <OrderList rows={rows} base="/admin/orders" />
    </section>
  );
}
