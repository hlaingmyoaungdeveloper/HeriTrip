import { ShopImage } from "@/components/shop-image";
import { Analytics } from "@/components/analytics";
import Link from "next/link";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro, Empty } from "@/components/catalog";
import { Action, Field } from "@/components/forms";
import { ProductForm } from "@/components/product-form";
import { mmk } from "@/lib/catalog";
import { SearchBar } from "@/components/search-bar";
import { PosWorkspace } from "@/components/pos-workspace";
export async function SellerWorkspace({
  section = "all",
  since,
  query = "",
  stockFilter = "",
  searchApplied = false,
}: {
  section?: string;
  since?: Date;
  query?: string;
  stockFilter?: string;
  searchApplied?: boolean;
}) {
  const u = await pageUser("/seller", "SELLER"),
    shop = await db.shop.findFirstOrThrow({
      where: { ownerId: u.id, status: "APPROVED" },
      include: {
        products: {
          where: {
            name: { contains: query },
            stock:
              stockFilter === "low"
                ? { lte: 5, gt: 0 }
                : stockFilter === "out"
                  ? 0
                  : undefined,
          },
          orderBy: { name: "asc" },
          include: { inventory: { orderBy: { id: "desc" }, take: 25 } },
        },
      },
    });
  const destinations = await db.destination.findMany({
    where: { status: "PUBLISHED" },
    select: { id: true, name: true },
  });
  return (
    <section className="wrap page stack">
      <div className="dashboard-header">
        <div>
          <Intro
            kicker={shop.demo ? "Demo shop · Seller dashboard" : "Seller dashboard"}
            title={`Welcome back, ${shop.name}`}
          />
        </div>
        <div className="dashboard-header-actions">
          <span className="dashboard-date">{new Date().toLocaleDateString("en-MM", { year:"numeric", month:"short", day:"numeric" })}</span>
          <Link className="button compact" href="/seller/products">Add product</Link>
        </div>
      </div>
      {["all", "dashboard", "analytics"].includes(section) && (
        <Analytics shopId={shop.id} since={since} />
      )}
      {section === "sales" && <Sales shopId={shop.id} since={since} />}
      {["inventory", "products"].includes(section) && (
        <SearchBar
          key={`${query}|${stockFilter}|${searchApplied}`}
          action={"/seller/" + section}
          label="Find product"
          placeholder="Product name"
          defaultValue={query}
          showClear={searchApplied}
        >
          <label>
            Stock
            <select name="availability" defaultValue={stockFilter}>
              <option value="">All products</option>
              <option value="low">Low stock</option>
              <option value="out">Out of stock</option>
            </select>
          </label>
        </SearchBar>
      )}
      <nav className="subnav">
        <Link href="/seller/orders">Seller orders</Link>
        <Link href={"/shops/" + shop.id}>Public shop</Link>
      </nav>
      {section === "pos" && (
        <PosWorkspace
          shopName={shop.name}
          products={shop.products
            .filter((product) => product.status === "APPROVED")
            .map((product) => ({
              id: product.id,
              name: product.name,
              category: product.category,
              price: product.price,
              stock: product.stock,
              image: product.image,
            }))}
        />
      )}
      {["all", "shop"].includes(section) && (
        <div className="panel">
          <details open={section === "shop"}>
            <summary>Edit shop profile</summary>
            <Action path="seller/shop" label="Save shop">
              <ShopImage initial={shop.image} />
              <ShopImage initial={shop.logo} label="Shop logo" name="logo" />
              <Field
                label="Business category"
                name="businessCategory"
                value={shop.businessCategory}
                required={false}
              />
              <Field
                label="Address"
                name="address"
                value={shop.address}
                required={false}
              />
              <Field
                label="Region"
                name="region"
                value={shop.region}
                required={false}
              />
              <Field
                label="Destination"
                name="destination"
                value={shop.destination}
                required={false}
              />
              <Field
                label="Latitude"
                name="latitude"
                type="number"
                value={shop.latitude}
                required={false}
              />
              <Field
                label="Longitude"
                name="longitude"
                type="number"
                value={shop.longitude}
                required={false}
              />
              <Field name="name" label="Shop name" value={shop.name} />
              <Field
                name="contact"
                label="Business contact"
                value={shop.contact}
              />
              <Field
                name="description"
                type="textarea"
                label="Description"
                value={shop.description}
              />
            </Action>
          </details>
        </div>
      )}
      {["all", "products"].includes(section) && (
        <div className="panel">
          <details>
            <summary>Add a listing</summary>
            <ProductForm destinations={destinations} />
          </details>
        </div>
      )}
      {["all", "products", "inventory"].includes(section) && (
        <>
          <h2>{section === "inventory" ? "Inventory" : "Your listings"}</h2>
          {!shop.products.length && <Empty>No products match this view.</Empty>}
          {shop.products.map((p) => (
            <div key={p.id} className="panel">
              <div className="row spread">
                <h3>{p.name}</h3>
                <span className="pill">{p.status}</span>
              </div>
              <p>
                {mmk(p.price)} · {p.stock} in stock
              </p>
              {p.stock <= 5 && (
                <b>{p.stock === 0 ? "Out of stock" : "Low stock"}</b>
              )}
              <details>
                <summary>Inventory history</summary>
                {p.inventory.length ? (
                  p.inventory.map((h) => (
                    <p key={h.id}>
                      {h.createdAt.toISOString().slice(0, 16)} UTC ·{" "}
                      {h.previous} → {h.stock}
                    </p>
                  ))
                ) : (
                  <p>No changes recorded.</p>
                )}
              </details>
              {section === "inventory" ? (
                <Action
                  path="seller/stock"
                  label="Update stock"
                  data={{ id: p.id, expectedStock: p.stock }}
                >
                  <Field
                    name="stock"
                    label="Units available"
                    type="number"
                    min={0}
                    value={p.stock}
                  />
                </Action>
              ) : (
                <>
                  <details>
                    <summary>Delete listing</summary>
                    <Action
                      path="seller/delete-product"
                      label="Confirm deletion"
                      confirmation="Delete this unused listing?"
                      data={{ id: p.id }}
                      quiet
                    />
                  </details>
                  {p.feedback && (
                    <p className="notice">Review feedback — {p.feedback}</p>
                  )}
                  <details>
                    <summary>Edit listing</summary>
                    <ProductForm destinations={destinations} product={p} />
                  </details>
                </>
              )}
            </div>
          ))}
        </>
      )}
    </section>
  );
}

async function Sales({ shopId, since }: { shopId: string; since?: Date }) {
  const where = {
    shopId,
    status: "DELIVERED" as const,
    createdAt: { gte: since },
  };
  const [summary, orders] = await Promise.all([
    db.order.aggregate({ where, _sum: { total: true }, _count: true }),
    db.order.findMany({
      where,
      select: { id: true, recipient: true, total: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return (
    <section className="stack">
      <h2>Sales ledger</h2>
      <form className="filters">
        <label>
          Orders since
          <input
            type="date"
            name="since"
            defaultValue={since?.toISOString().slice(0, 10)}
          />
        </label>
        <button className="button">Apply dates</button>
      </form>
      <div className="panel">
        <strong>{mmk(summary._sum.total ?? 0)}</strong>
        <p>{summary._count} delivered orders</p>
      </div>
      {orders.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Recipient</th>
                <th>Order date</th>
                <th>Delivered value</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={"/seller/orders/" + o.id} prefetch={false}>
                      {o.id.slice(-8)}
                    </Link>
                  </td>
                  <td>{o.recipient}</td>
                  <td>{o.createdAt.toISOString().slice(0, 10)}</td>
                  <td>{mmk(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No delivered sales in this period.</p>
      )}
    </section>
  );
}
