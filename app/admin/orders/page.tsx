import { OrderStatus } from "@prisma/client";
import Link from "next/link";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro, Empty } from "@/components/catalog";
import { Action } from "@/components/forms";
import { SearchBar } from "@/components/search-bar";
import { transitions } from "@/lib/orders";
import { param, type Query } from "@/lib/catalog";
import { Money } from "@/components/currency-provider";
import {
  AdminDataCard,
  AdminNumberCell,
  AdminNumberHeader,
  AdminPagination,
  AdminStatusBadge,
  AdminViewSwitcher,
  adminPage,
  adminPageCount,
} from "@/components/admin-ui";

const pageSize = 10;

function day(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(value + "T00:00:00Z");
  return date.toISOString().slice(0, 10) === value ? date : undefined;
}

function orderDate(date: Date) {
  return date.toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default async function Orders({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  await pageUser("/admin/orders", "ADMIN");
  const query = await searchParams;
  const view = param(query, "view") === "cards" ? "cards" : "table";
  const term = param(query, "q");
  const statusValue = param(query, "status");
  const status = Object.values(OrderStatus).find(
    (value) => value === statusValue,
  );
  const sort = ["oldest", "total-high", "total-low"].includes(
    param(query, "sort"),
  )
    ? param(query, "sort")
    : "newest";
  const from = day(param(query, "from"));
  const until = day(param(query, "until"));
  if (until) until.setUTCDate(until.getUTCDate() + 1);
  const shopId = param(query, "shop");
  const where = {
    OR: [
      { id: { contains: term } },
      { shop: { name: { contains: term } } },
      { user: { name: { contains: term } } },
      { user: { email: { contains: term } } },
    ],
    shopId: shopId || undefined,
    status,
    createdAt: { gte: from, lt: until },
  };
  const [shops, total] = await Promise.all([
    db.shop.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    db.order.count({ where }),
  ]);
  const pages = adminPageCount(total, pageSize);
  const page = Math.min(adminPage(query), pages);
  const orderBy =
    sort === "oldest"
      ? [{ createdAt: "asc" as const }, { id: "asc" as const }]
      : sort === "total-high"
        ? [{ total: "desc" as const }, { id: "asc" as const }]
        : sort === "total-low"
          ? [{ total: "asc" as const }, { id: "asc" as const }]
          : [{ createdAt: "desc" as const }, { id: "desc" as const }];
  const rows = await db.order.findMany({
    where,
    select: {
      id: true,
      status: true,
      total: true,
      createdAt: true,
      shop: { select: { id: true, name: true } },
      user: { select: { name: true, email: true } },
      items: {
        select: { id: true, name: true, quantity: true },
      },
    },
    orderBy,
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return (
    <section className="wrap page stack">
      <Intro title="Platform orders" />
      <SearchBar
        key={JSON.stringify(query)}
        action="/admin/orders"
        label="Search orders"
        placeholder="Order ID, customer or seller"
        defaultValue={term}
        showClear={param(query, "searchApplied") === "1"}
        clearParams={{
          ...(view === "cards" ? { view } : {}),
          ...(shopId ? { shop: shopId } : {}),
          ...(status ? { status } : {}),
          ...(param(query, "from") ? { from: param(query, "from") } : {}),
          ...(param(query, "until") ? { until: param(query, "until") } : {}),
          ...(sort !== "newest" ? { sort } : {}),
        }}
      >
        <input type="hidden" name="view" value={view} />
        <label>
          Seller
          <select name="shop" defaultValue={shopId}>
            <option value="">All shops</option>
            {shops.map((shop) => (
              <option key={shop.id} value={shop.id}>
                {shop.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={status}>
            <option value="">All statuses</option>
            {Object.values(OrderStatus).map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          From (UTC)
          <input type="date" name="from" defaultValue={param(query, "from")} />
        </label>
        <label>
          Through (UTC)
          <input type="date" name="until" defaultValue={param(query, "until")} />
        </label>
        <label>
          Sort by
          <select name="sort" defaultValue={sort}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="total-high">Total: high to low</option>
            <option value="total-low">Total: low to high</option>
          </select>
        </label>
      </SearchBar>
      <AdminViewSwitcher path="/admin/orders" query={query} view={view} />
      {!total ? (
        <Empty>No orders match these filters.</Empty>
      ) : view === "table" ? (
        <div className="table-scroll admin-table-scroll">
          <table className="admin-data-table">
            <thead>
              <tr>
                <AdminNumberHeader />
                <th scope="col">Order ID</th>
                <th scope="col">Customer</th>
                <th scope="col">Order date</th>
                <th scope="col">Total amount</th>
                <th scope="col">Order status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((order, index) => (
                <tr key={order.id}>
                  <AdminNumberCell
                    page={page}
                    rowIndex={index}
                    pageSize={pageSize}
                  />
                  <td>
                    <Link href={"/admin/orders/" + order.id}>
                      Order {order.id.slice(-8).toUpperCase()}
                    </Link>
                  </td>
                  <td>
                    <span>{order.user.name}</span>
                    <small>{order.user.email}</small>
                  </td>
                  <td>{orderDate(order.createdAt)}</td>
                  <td><Money amount={order.total} /></td>
                  <td>
                    <AdminStatusBadge status={order.status} />
                  </td>
                  <td>
                    <div className="admin-table-actions">
                      <Link
                        className="button secondary"
                        href={"/admin/orders/" + order.id}
                      >
                        View
                      </Link>
                      {transitions[order.status].includes("CANCELLED") && (
                        <Action
                          path="admin/cancel-order"
                          label="Cancel"
                          confirmation="Cancel this order and restore its stock?"
                          data={{ id: order.id }}
                          quiet
                          toastSuccess
                          className="admin-inline-action"
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-card-grid admin-order-grid">
          {rows.map((order) => (
            <AdminDataCard className="admin-order-card" key={order.id}>
              <div className="admin-order-card-heading">
                <div>
                  <span className="admin-card-eyebrow">Order</span>
                  <h2>Order {order.id.slice(-8).toUpperCase()}</h2>
                </div>
                <AdminStatusBadge status={order.status} />
              </div>
              <dl className="admin-record-details">
                <div>
                  <dt>Customer</dt>
                  <dd>{order.user.name}</dd>
                </div>
                <div>
                  <dt>Order date</dt>
                  <dd>{orderDate(order.createdAt)}</dd>
                </div>
                <div>
                  <dt>Seller</dt>
                  <dd>{order.shop.name}</dd>
                </div>
              </dl>
              <div className="admin-order-card-items">
                <strong>Items</strong>
                <ul>
                  {order.items.slice(0, 3).map((item) => (
                    <li key={item.id}>
                      {item.name} × {item.quantity}
                    </li>
                  ))}
                  {order.items.length > 3 && (
                    <li>and {order.items.length - 3} more</li>
                  )}
                  {!order.items.length && <li>No item details</li>}
                </ul>
              </div>
              <div className="admin-order-card-footer">
                <strong><Money amount={order.total} /></strong>
                <div className="admin-card-actions">
                  <Link
                    className="button secondary"
                    href={"/admin/orders/" + order.id}
                  >
                    View details
                  </Link>
                  {transitions[order.status].includes("CANCELLED") && (
                    <Action
                      path="admin/cancel-order"
                      label="Cancel"
                      confirmation="Cancel this order and restore its stock?"
                      data={{ id: order.id }}
                      quiet
                      toastSuccess
                      className="admin-inline-action"
                    />
                  )}
                </div>
              </div>
            </AdminDataCard>
          ))}
        </div>
      )}
      <AdminPagination
        path="/admin/orders"
        query={query}
        page={page}
        pageSize={pageSize}
        total={total}
      />
    </section>
  );
}
