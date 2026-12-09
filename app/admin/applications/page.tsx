import Link from "next/link";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro, Empty } from "@/components/catalog";
import { Moderate } from "@/components/moderate";
import { SearchBar } from "@/components/search-bar";
import {
  AdminDataCard,
  AdminPagination,
  AdminStatusBadge,
  adminPage,
  adminPageCount,
} from "@/components/admin-ui";
import { param, type Query } from "@/lib/catalog";

const pageSize = 9;

export default async function Applications({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  await pageUser("/admin/applications", "ADMIN");
  const query = await searchParams;
  const term = param(query, "q");
  const where = {
    OR: [
      { name: { contains: term } },
      { owner: { name: { contains: term } } },
    ],
  };
  const total = await db.shop.count({ where });
  const pages = adminPageCount(total, pageSize);
  const page = Math.min(adminPage(query), pages);
  const rows = await db.shop.findMany({
    where,
    include: {
      reviews: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      },
      owner: { select: { id: true, name: true, createdAt: true } },
    },
    orderBy: [{ owner: { createdAt: "desc" } }, { id: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return (
    <section className="wrap page stack">
      <Intro title="Seller applications" />
      <SearchBar
        key={JSON.stringify(query)}
        action="/admin/applications"
        label="Search applications"
        placeholder="Shop or owner name"
        defaultValue={term}
        showClear={query.searchApplied === "1"}
      />
      {!total ? (
        <Empty>No applications await review.</Empty>
      ) : (
        <div className="admin-card-grid admin-application-grid">
          {rows.map((shop) => (
            <AdminDataCard className="admin-application-card" key={shop.id}>
              <div className="admin-data-card-heading">
                <div>
                  <span className="admin-card-eyebrow">Seller application</span>
                  <h2>{shop.name}</h2>
                </div>
                <AdminStatusBadge status={shop.status} />
              </div>
              <dl className="admin-record-details">
                <div>
                  <dt>Applicant</dt>
                  <dd>{shop.owner.name}</dd>
                </div>
                <div>
                  <dt>Business category</dt>
                  <dd>{shop.businessCategory || "Not provided"}</dd>
                </div>
                <div>
                  <dt>Application date</dt>
                  <dd>
                    {(
                      shop.reviews[0]?.createdAt ?? shop.owner.createdAt
                    ).toLocaleDateString("en", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      timeZone: "UTC",
                    })}
                  </dd>
                </div>
              </dl>
              <p className="admin-card-description">{shop.description}</p>
              <p className="admin-card-meta">
                {[shop.contact, shop.address, shop.region]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <div className="admin-card-actions">
                <Link
                  className="button secondary"
                  href={"/admin/applications/" + shop.id}
                >
                  View details
                </Link>
                {shop.status === "PENDING" && (
                  <Moderate id={shop.id} kind="application" />
                )}
              </div>
              {!!shop.reviews.length && (
                <details className="admin-card-history">
                  <summary>Previous decisions</summary>
                  {shop.reviews.map((review) => (
                    <p key={review.id}>
                      {review.createdAt.toLocaleDateString("en", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        timeZone: "UTC",
                      })}
                      {" · "}
                      {review.status}
                      {review.feedback ? " · " + review.feedback : ""}
                    </p>
                  ))}
                </details>
              )}
            </AdminDataCard>
          ))}
        </div>
      )}
      <AdminPagination
        path="/admin/applications"
        query={query}
        page={page}
        pageSize={pageSize}
        total={total}
      />
    </section>
  );
}
