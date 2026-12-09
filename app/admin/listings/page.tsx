import { Listing } from "@prisma/client";
import { Action } from "@/components/forms";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro, Empty, Photo } from "@/components/catalog";
import { ProductPhotos } from "@/components/product-photos";
import { Moderate } from "@/components/moderate";
import { param, type Query } from "@/lib/catalog";
import { Money } from "@/components/currency-provider";
import { SearchBar } from "@/components/search-bar";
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

export default async function Listings({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  await pageUser("/admin/listings", "ADMIN");
  const query = await searchParams;
  const view = param(query, "view") === "cards" ? "cards" : "table";
  const term = param(query, "q");
  const status = Object.values(Listing).find(
    (value) => value === param(query, "status"),
  );
  const sort = [
    "newest",
    "name",
    "price-low",
    "price-high",
    "stock-low",
  ].includes(param(query, "sort"))
    ? param(query, "sort")
    : "newest";
  const where = {
    status,
    OR: [
      { name: { contains: term } },
      { shop: { name: { contains: term } } },
    ],
  };
  const total = await db.product.count({ where });
  const pages = adminPageCount(total, pageSize);
  const page = Math.min(adminPage(query), pages);
  const orderBy =
    sort === "name"
      ? [{ name: "asc" as const }, { id: "asc" as const }]
      : sort === "price-low"
        ? [{ price: "asc" as const }, { id: "asc" as const }]
        : sort === "price-high"
          ? [{ price: "desc" as const }, { id: "asc" as const }]
          : sort === "stock-low"
            ? [{ stock: "asc" as const }, { id: "asc" as const }]
            : [{ createdAt: "desc" as const }, { id: "desc" as const }];
  const rows = await db.product.findMany({
    where,
    orderBy,
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: { shop: { select: { name: true } } },
  });

  return (
    <section className="wrap page stack">
      <Intro title="Product management" />
      <SearchBar
        key={JSON.stringify(query)}
        action="/admin/listings"
        label="Search products or shops"
        placeholder="Product or shop name"
        defaultValue={term}
        showClear={query.searchApplied === "1"}
        clearParams={{
          ...(view === "cards" ? { view } : {}),
          ...(status ? { status } : {}),
          ...(sort !== "newest" ? { sort } : {}),
        }}
      >
        <input type="hidden" name="view" value={view} />
        <label>
          Status
          <select name="status" defaultValue={status}>
            <option value="">All statuses</option>
            {Object.values(Listing).map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          Sort by
          <select name="sort" defaultValue={sort}>
            <option value="newest">Newest first</option>
            <option value="name">Name</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="stock-low">Stock: low to high</option>
          </select>
        </label>
      </SearchBar>
      <AdminViewSwitcher path="/admin/listings" query={query} view={view} />
      {!total ? (
        <Empty>No products match these filters.</Empty>
      ) : view === "table" ? (
        <div className="table-scroll admin-table-scroll">
          <table className="admin-data-table">
            <thead>
              <tr>
                <AdminNumberHeader />
                <th scope="col">Product image</th>
                <th scope="col">Product name</th>
                <th scope="col">Seller</th>
                <th scope="col">Category</th>
                <th scope="col">Price</th>
                <th scope="col">Stock</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((product, index) => (
                <tr key={product.id}>
                  <AdminNumberCell
                    page={page}
                    rowIndex={index}
                    pageSize={pageSize}
                  />
                  <td>
                    <span className="admin-table-image">
                      <Photo src={product.image} alt={product.name} />
                    </span>
                  </td>
                  <td>
                    <strong>{product.name}</strong>
                  </td>
                  <td>{product.shop.name}</td>
                  <td>{product.category}</td>
                  <td><Money amount={product.price} /></td>
                  <td>{product.stock}</td>
                  <td>
                    <AdminStatusBadge status={product.status} />
                  </td>
                  <td>
                    <div className="admin-table-actions">
                      {product.status === "PENDING" && (
                        <Moderate id={product.id} kind="listing" />
                      )}
                      <details>
                        <summary className="button secondary">View</summary>
                        <div className="admin-action-popover">
                          <p>{product.description}</p>
                          {product.feedback && (
                            <p>
                              <strong>Review feedback:</strong>{" "}
                              {product.feedback}
                            </p>
                          )}
                          <ProductPhotos product={product} />
                        </div>
                      </details>
                      {product.status !== "ARCHIVED" && (
                        <Action
                          path="admin/archive-listing"
                          label="Archive"
                          data={{ id: product.id }}
                          confirmation="Archive this listing and remove it from sale?"
                          quiet
                          toastSuccess
                          className="admin-inline-action"
                        />
                      )}
                      <Action
                        path="admin/delete-product"
                        label="Delete"
                        data={{ id: product.id }}
                        confirmation="Delete this product? Products in carts or orders must be archived instead."
                        quiet
                        toastSuccess
                        className="admin-inline-action"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-card-grid admin-product-grid">
          {rows.map((product) => (
            <AdminDataCard className="admin-product-card" key={product.id}>
              <div className="admin-product-image">
                <Photo src={product.image} alt={product.name} />
              </div>
              <div className="admin-product-heading">
                <div>
                  <span className="admin-card-eyebrow">{product.category}</span>
                  <h2>{product.name}</h2>
                </div>
                <AdminStatusBadge status={product.status} />
              </div>
              <p className="admin-product-seller">{product.shop.name}</p>
              <div className="admin-product-facts">
                <span><Money amount={product.price} /></span>
                <span>{product.stock} in stock</span>
              </div>
              <div className="admin-card-actions">
                <details>
                  <summary className="button secondary">View details</summary>
                  <div className="admin-action-popover">
                    <p>{product.description}</p>
                    {product.feedback && (
                      <p>
                        <strong>Review feedback:</strong> {product.feedback}
                      </p>
                    )}
                    <ProductPhotos product={product} />
                  </div>
                </details>
                {product.status !== "ARCHIVED" && (
                  <Action
                    path="admin/archive-listing"
                    label="Archive"
                    data={{ id: product.id }}
                    confirmation="Archive this listing and remove it from sale?"
                    quiet
                    toastSuccess
                    className="admin-inline-action"
                  />
                )}
                <Action
                  path="admin/delete-product"
                  label="Delete"
                  data={{ id: product.id }}
                  confirmation="Delete this product? Products in carts or orders must be archived instead."
                  quiet
                  toastSuccess
                  className="admin-inline-action"
                />
              </div>
              {product.status === "PENDING" && (
                <Moderate id={product.id} kind="listing" />
              )}
            </AdminDataCard>
          ))}
        </div>
      )}
      <AdminPagination
        path="/admin/listings"
        query={query}
        page={page}
        pageSize={pageSize}
        total={total}
      />
    </section>
  );
}
