import { Listing } from "@prisma/client";
import { Action, Field } from "@/components/forms";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro, Empty } from "@/components/catalog";
import { ProductPhotos } from "@/components/product-photos";
import { Moderate } from "@/components/moderate";
import { mmk } from "@/lib/catalog";
import { SearchBar } from "@/components/search-bar";
export default async function Listings({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; searchApplied?: string }>;
}) {
  await pageUser("/admin/listings", "ADMIN");
  const q = await searchParams,
    status = Object.values(Listing).find((s) => s === q.status);
  const rows = await db.product.findMany({
    where: {
      status,
      OR: [
        { name: { contains: q.q || "" } },
        { shop: { name: { contains: q.q || "" } } },
      ],
    },
    orderBy: { name: "asc" },
    include: { shop: { select: { name: true } } },
  });
  return (
    <section className="wrap page narrow stack">
      <Intro title="Listing moderation" />
      <SearchBar
        key={JSON.stringify(q)}
        action="/admin/listings"
        label="Search products or shops"
        placeholder="Product or shop name"
        defaultValue={q.q}
        showClear={q.searchApplied === "1"}
      >
        <label>
          Status
          <select name="status" defaultValue={status}>
            <option value="">All</option>
            {Object.values(Listing).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </SearchBar>
      {!rows.length && <Empty>No listings await review.</Empty>}
      {rows.map((p) => (
        <div className="panel stack" key={p.id}>
          <h2>{p.name}</h2>
          <p>
            {p.shop.name} · {p.category} · {mmk(p.price)} · {p.stock} in stock
          </p>
          <details>
            <summary>Edit product information</summary>
            <Action
              path="admin/edit-product"
              label="Save product"
              data={{ id: p.id }}
            >
              <Field name="name" label="Product name" value={p.name} />
              <Field
                name="description"
                label="Description"
                type="textarea"
                value={p.description}
              />
              <Field name="category" label="Category" value={p.category} />
              <Field
                name="price"
                type="number"
                label="Price in MMK"
                min={1}
                value={p.price}
              />
            </Action>
          </details>
          <ProductPhotos product={p} />
          <p>{p.description}</p>
          <span className="pill">{p.status}</span>
          {p.status === "PENDING" && <Moderate id={p.id} kind="listing" />}
          {p.status !== "ARCHIVED" && (
            <Action
              path="admin/archive-listing"
              label="Archive listing"
              confirmation="Archive this listing and stop new purchases?"
              data={{ id: p.id }}
              quiet
            />
          )}
        </div>
      ))}
    </section>
  );
}
