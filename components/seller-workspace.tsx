import { ShopImage } from "@/components/shop-image";
import { Analytics } from "@/components/analytics";
import Link from "next/link";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Empty } from "@/components/catalog";
import { Action, Field } from "@/components/forms";
import { ProductForm } from "@/components/product-form";
import { SearchBar } from "@/components/search-bar";
import { PosWorkspace } from "@/components/pos-workspace";
import { ReportWorkspace } from "@/components/report-workspace";
import {
  SellerDashboardOverview,
  type SellerDashboardMetric,
} from "@/components/seller-dashboard-overview";
import {
  BadgeDollarSign,
  Package,
  PackageSearch,
  ShoppingBag,
  TimerReset,
} from "lucide-react";
import { MockProductCatalog } from "@/components/mock-product-catalog";
import { PriceDisplay } from "@/components/price-display";
import { Money } from "@/components/currency-provider";
export async function SellerWorkspace({
  section = "all",
  since,
  query = "",
  stockFilter = "",
  searchApplied = false,
  categoryFilter = "",
  statusFilter = "",
  pageParam = "1",
}: {
  section?: string;
  since?: Date;
  query?: string;
  stockFilter?: string;
  searchApplied?: boolean;
  categoryFilter?: string;
  statusFilter?: string;
  pageParam?: string;
}) {
  const u = await pageUser("/seller", "SELLER"),
    shop = await db.shop.findFirstOrThrow({
      where: { ownerId: u.id, status: "APPROVED" },
      include: {
        products: {
          where: {
            name: { contains: query },
            category: categoryFilter ? categoryFilter : undefined,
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
  const filteredProducts = shop.products.filter(
    (product) =>
      (!categoryFilter || product.category.toLowerCase().includes(categoryFilter.toLowerCase())) &&
      (!statusFilter || product.status === statusFilter),
  );
  const productPageSize = 10;
  const productPages = Math.max(1, Math.ceil(filteredProducts.length / productPageSize));
  const productPage = Math.min(
    productPages,
    Math.max(1, Number.parseInt(pageParam, 10) || 1),
  );
  const dashboardStats = ["all", "dashboard"].includes(section)
    ? await Promise.all([
        db.product.count({ where: { shopId: shop.id } }),
        db.order.count({ where: { shopId: shop.id } }),
        db.order.count({ where: { shopId: shop.id, status: "PENDING" } }),
        db.order.aggregate({
          where: { shopId: shop.id, status: "DELIVERED" },
          _sum: { total: true },
        }),
        db.product.count({ where: { shopId: shop.id, stock: { lte: 5 } } }),
      ]).then(([products, orders, pending, revenue, lowStock]) => ({
        products,
        orders,
        pending,
        revenue: Number(revenue._sum.total ?? 0),
        lowStock,
      }))
    : null;
  const storeLocation = [shop.address, shop.destination, shop.region]
    .filter(Boolean)
    .join(" · ");
  const dashboardMetrics: SellerDashboardMetric[] | null = dashboardStats
    ? [
        {
          label: "Total products",
          labelKey: "seller.totalProducts",
          value: dashboardStats.products,
          href: "/seller/products",
          icon: Package,
        },
        {
          label: "Total orders",
          labelKey: "seller.totalOrders",
          value: dashboardStats.orders,
          href: "/seller/orders",
          icon: ShoppingBag,
        },
        {
          label: "Pending orders",
          labelKey: "seller.pendingOrders",
          value: dashboardStats.pending,
          href: "/seller/orders",
          icon: TimerReset,
        },
        {
          label: "Delivered revenue",
          labelKey: "seller.deliveredRevenue",
          value: <Money amount={dashboardStats.revenue} />,
          href: "/seller/analytics",
          icon: BadgeDollarSign,
        },
        {
          label: "Low-stock items",
          labelKey: "seller.lowStock",
          value: dashboardStats.lowStock,
          href: "/seller/products",
          icon: PackageSearch,
        },
      ]
    : null;
  return (
    <section className="wrap page stack">
      {dashboardMetrics && (
        <SellerDashboardOverview
          shopName={shop.name}
          metrics={dashboardMetrics}
        />
      )}
      {["all", "dashboard"].includes(section) && (
        <Analytics shopId={shop.id} since={since} />
      )}
      {section === "analytics" && (
        <ReportWorkspace products={shop.products.map((product) => ({ id: product.id, name: product.name }))} />
      )}
      {["all", "products"].includes(section) && (
        <div className="section-head seller-products-heading">
          <div>
            <span className="eyebrow">Catalog</span>
            <h1>My products</h1>
          </div>
          <details className="destination-create">
            <summary className="button">+ Add New Product</summary>
            <div className="destination-create-panel panel seller-product-create-panel">
              <h2>Add new product</h2>
              <p>Enter the product details and save it to your catalog.</p>
              <ProductForm destinations={destinations} />
            </div>
          </details>
        </div>
      )}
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
          {section === "products" && (
            <>
              <label>
                Category
                <input name="category" defaultValue={categoryFilter} />
              </label>
              <label>
                Status
                <select name="status" defaultValue={statusFilter}>
                  <option value="">All statuses</option>
                  <option value="DRAFT">Draft</option>
                  <option value="PENDING">Pending</option>
                  <option value="APPROVED">Approved</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </label>
            </>
          )}
        </SearchBar>
      )}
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
        <section className="store-profile">
          <header className="store-profile-header">
            {shop.logo ? (
              <img className="store-profile-logo" src={shop.logo} alt={`${shop.name} logo`} />
            ) : (
              <span className="store-profile-avatar">{shop.name.slice(0, 1).toUpperCase()}</span>
            )}
            <div>
              <span className="eyebrow">Store profile</span>
              <h1>{shop.name}</h1>
              <p>{shop.businessCategory || "Business category not set"}</p>
              <span className="store-profile-status">{shop.status}</span>
            </div>
            {shop.image && <img className="store-profile-cover" src={shop.image} alt={`${shop.name} cover`} />}
          </header>
          <div className="store-profile-overview">
            <section className="panel store-profile-info">
              <h2>About this store</h2>
              <p>{shop.description || "Add a short description to introduce your store."}</p>
            </section>
            <section className="panel store-profile-info">
              <h2>Contact and location</h2>
              <dl>
                <div><dt>Business contact</dt><dd>{shop.contact || "Not provided"}</dd></div>
                <div><dt>Location</dt><dd>{storeLocation || "Not provided"}</dd></div>
              </dl>
            </section>
          </div>
          <details className="store-profile-edit">
            <summary className="button secondary store-profile-edit-button">Edit Profile</summary>
            <Action path="seller/shop" label="Save Changes" success="Store profile updated." toastSuccess cancelLabel="Cancel" className="form store-profile-form">
            <section className="panel store-profile-section">
              <h2>Store information</h2>
              <div className="grid two">
                <Field name="name" label="Shop name" value={shop.name} placeholder="Enter your store name" />
                <Field label="Business category" name="businessCategory" value={shop.businessCategory} required={false} placeholder="e.g. Traditional crafts" />
              </div>
              <Field name="description" type="textarea" label="Store description" value={shop.description} placeholder="Introduce your store and its products" />
            </section>
            <section className="panel store-profile-section">
              <h2>Contact and location</h2>
              <div className="grid two">
                <Field name="contact" label="Business contact" value={shop.contact} placeholder="Phone number or email" />
                <Field label="Address" name="address" value={shop.address} required={false} placeholder="Street, village, or township" />
                <Field label="Region" name="region" value={shop.region} required={false} placeholder="Enter the region" />
                <Field label="Destination" name="destination" value={shop.destination} required={false} placeholder="Nearest destination" />
                <Field label="Latitude" name="latitude" type="number" value={shop.latitude} required={false} placeholder="e.g. 21.17" />
                <Field label="Longitude" name="longitude" type="number" value={shop.longitude} required={false} placeholder="e.g. 94.86" />
              </div>
            </section>
            <section className="panel store-profile-section">
              <h2>Images</h2>
              <div className="grid two">
                <ShopImage initial={shop.logo} label="Shop logo" name="logo" />
                <ShopImage initial={shop.image} label="Shop cover" name="image" />
              </div>
            </section>
            </Action>
          </details>
        </section>
      )}
      {["all", "products"].includes(section) && (
        <section className="seller-products">
          {shop.products.length > 0 && (
            <div className="table-scroll">
              <table className="seller-data-table">
              <thead>
                <tr><th>No.</th><th>Product image</th><th>Product name</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filteredProducts
                  .slice((productPage - 1) * productPageSize, productPage * productPageSize)
                  .map((p, index) => (
                    <tr key={p.id}>
                      <td>{index + 1}</td>
                      <td>{p.image ? <img className="seller-product-image" src={p.image} alt={p.name} /> : <span className="seller-product-placeholder">—</span>}</td>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.category}</td>
                      <td><PriceDisplay price={p.price} compact /></td>
                      <td>{p.stock}</td>
                      <td><span className="admin-status-badge" data-status={p.status.toLowerCase()}>{p.status}</span></td>
                      <td>
                        <div className="seller-table-actions">
                          <details>
                            <summary className="button secondary compact">View</summary>
                            <div className="admin-action-popover">
                              <p>{p.description}</p>
                              {p.feedback && <p>Review feedback: {p.feedback}</p>}
                              <ProductForm destinations={destinations} product={p} />
                            </div>
                          </details>
                          <details>
                            <summary className="button secondary compact">Edit</summary>
                            <div className="admin-action-popover">
                              <ProductForm destinations={destinations} product={p} />
                            </div>
                          </details>
                          <Action path="seller/delete-product" label="Delete" data={{ id: p.id }} confirmation="Delete this unused listing?" quiet toastSuccess className="admin-inline-action" />
                          {p.status !== "ARCHIVED" ? (
                            <Action path="seller/product" label="Archive" data={{ id: p.id, expectedStock: p.stock, name: p.name, description: p.description, category: p.category, price: p.price, stock: p.stock, image: p.image || "", status: "ARCHIVED", originId: p.originId || "", gallery: [] }} quiet toastSuccess className="admin-inline-action" />
                          ) : (
                            <Action path="seller/product" label="Restore" data={{ id: p.id, expectedStock: p.stock, name: p.name, description: p.description, category: p.category, price: p.price, stock: p.stock, image: p.image || "", status: "DRAFT", originId: p.originId || "", gallery: [] }} quiet toastSuccess className="admin-inline-action" />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
              </table>
            </div>
          )}
          {!shop.products.length ? (
            <MockProductCatalog sellerName={shop.name} />
          ) : (
            !filteredProducts.length && <Empty>No products match this view.</Empty>
          )}
          {filteredProducts.length > 0 && (
            <nav className="pagination" aria-label="Product pagination">
              {productPage > 1 && <Link href={`/seller/products?page=${productPage - 1}`}>Previous</Link>}
              <span>Page {productPage} of {productPages}</span>
              {productPage < productPages && <Link href={`/seller/products?page=${productPage + 1}`}>Next</Link>}
            </nav>
          )}
        </section>
      )}
    </section>
  );
}
