import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro } from "@/components/catalog";
import { Action } from "@/components/forms";
import { param, type Query } from "@/lib/catalog";
import { Money } from "@/components/currency-provider";
import { StatusBadge } from "@/components/status-badge";
import Link from "next/link";
export default async function Orders({ searchParams }: { searchParams: Promise<Query> }) {
  const u = await pageUser("/seller/orders", "SELLER"),
    query = await searchParams,
    term = param(query, "q"),
    status = param(query, "status"),
    statusValues = ["PENDING","CONFIRMED","PROCESSING","SHIPPED","DELIVERED","CANCELLED"] as const,
    totalQuery = await db.order.count({
      where: {
        shop: { ownerId: u.id, status: "APPROVED" },
        ...(status && statusValues.includes(status as never) ? { status: status as never } : {}),
        OR: term ? [{ id: { contains: term } }, { recipient: { contains: term } }, { user: { name: { contains: term } } }] : undefined,
      },
    }),
    pageSize = 10,
    pages = Math.max(1, Math.ceil(totalQuery / pageSize)),
    requestedPage = Number(param(query, "page")),
    page = Math.min(pages, Math.max(1, Number.isInteger(requestedPage) ? requestedPage : 1)),
    orders = await db.order.findMany({
      where: {
        shop: { ownerId: u.id, status: "APPROVED" },
        ...(status && statusValues.includes(status as never) ? { status: status as never } : {}),
        OR: term ? [{ id: { contains: term } }, { recipient: { contains: term } }, { user: { name: { contains: term } } }] : undefined,
      },
      select: {
        id: true,
        status: true,
        total: true,
        createdAt: true,
        recipient: true,
        user: { select: { name: true } },
        items: { select: { name: true, quantity: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  return (
    <section className="wrap page">
      <Intro kicker="Seller dashboard" title="Shop orders" />
      <form className="filters" action="/seller/orders">
        <label>Search <input name="q" defaultValue={term} placeholder="Order ID or customer" /></label>
        <label>Status
          <select name="status" defaultValue={status}>
            <option value="">All statuses</option>
            {statusValues.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <button className="button">Apply</button>
      </form>
      <div className="table-scroll seller-orders-table-scroll">
        <table className="seller-data-table">
          <thead><tr><th>No.</th><th>Order ID</th><th>Customer</th><th>Order date</th><th>Product</th><th>Quantity</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {orders.map((order, index) => {
              const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
              const nextStatuses = order.status === "PENDING" ? ["CONFIRMED","CANCELLED"] : order.status === "CONFIRMED" ? ["PROCESSING","CANCELLED"] : order.status === "PROCESSING" ? ["SHIPPED","CANCELLED"] : order.status === "SHIPPED" ? ["DELIVERED"] : [];
              return (
                <tr key={order.id}>
                  <td>{(page - 1) * pageSize + index + 1}</td>
                  <td><strong>{order.id.slice(-8).toUpperCase()}</strong></td>
                  <td>{order.recipient || order.user.name}</td>
                  <td>{order.createdAt.toISOString().slice(0,10)}</td>
                  <td className="seller-order-products">{order.items.map((item) => item.name).join(", ")}</td>
                  <td>{quantity}</td>
                  <td><Money amount={order.total} /></td>
                  <td><StatusBadge status={order.status} /></td>
                  <td>
                    <div className="seller-table-actions">
                      <Link className="button secondary compact" href={`/seller/orders/${order.id}`}>View</Link>
                      {nextStatuses.length > 0 && (
                        <details className="seller-order-update">
                          <summary className="button secondary compact">Update</summary>
                          <div className="seller-order-update-menu">
                            {nextStatuses.map((next) => (
                              <Action key={next} path="seller/order" label={next[0] + next.slice(1).toLowerCase()}
                                data={{ id: order.id, status: next }}
                                confirmation={`Change order status to ${next.toLowerCase()}?`}
                                quiet toastSuccess className="admin-inline-action" />
                            ))}
                          </div>
                        </details>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!orders.length && <p className="empty">No orders match these filters.</p>}
      {totalQuery > 0 && (
        <nav className="pagination seller-orders-pagination" aria-label="Order pagination">
          <span className="seller-orders-pagination-summary">
            Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, totalQuery)} of {totalQuery} orders
          </span>
          <div className="seller-orders-pagination-controls">
            {page > 1 ? (
              <Link href={`/seller/orders?page=${page - 1}${term ? `&q=${encodeURIComponent(term)}` : ""}${status ? `&status=${status}` : ""}`}>Previous</Link>
            ) : <span aria-disabled="true">Previous</span>}
            {Array.from({ length: pages }, (_, i) => i + 1).map((number) => (
              number === page ? (
                <span key={number} aria-current="page">{number}</span>
              ) : (
                <Link key={number} href={`/seller/orders?page=${number}${term ? `&q=${encodeURIComponent(term)}` : ""}${status ? `&status=${status}` : ""}`}>{number}</Link>
              )
            ))}
            {page < pages ? (
              <Link href={`/seller/orders?page=${page + 1}${term ? `&q=${encodeURIComponent(term)}` : ""}${status ? `&status=${status}` : ""}`}>Next</Link>
            ) : <span aria-disabled="true">Next</span>}
          </div>
        </nav>
      )}
    </section>
  );
}
