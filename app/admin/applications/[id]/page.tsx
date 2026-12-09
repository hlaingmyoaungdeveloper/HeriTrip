import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro } from "@/components/catalog";
import { AdminStatusBadge } from "@/components/admin-ui";
import { Moderate } from "@/components/moderate";
import { optimizedImageSource } from "@/lib/images";

export default async function ApplicationDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await pageUser("/admin/applications", "ADMIN");
  const { id } = await params;
  const shop = await db.shop.findUnique({
    where: { id },
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          active: true,
          role: true,
          createdAt: true,
        },
      },
      reviews: { orderBy: [{ createdAt: "desc" }, { id: "desc" }] },
    },
  });
  if (!shop) notFound();

  return (
    <section className="wrap page stack">
      <Intro title={shop.name} kicker="Seller application">
        Complete application record and review status.
      </Intro>
      <section className="panel application-details">
        <div className="application-details-heading">
          <div>
            <span className="admin-card-eyebrow">Application</span>
            <h2>{shop.name}</h2>
          </div>
          <AdminStatusBadge status={shop.status} />
        </div>
        {(shop.image || shop.logo) && (
          <div className="application-documents">
            {shop.logo && (
              <figure>
                <img src={optimizedImageSource(shop.logo)} alt={`${shop.name} logo`} />
                <figcaption>Shop logo</figcaption>
              </figure>
            )}
            {shop.image && (
              <figure>
                <img src={optimizedImageSource(shop.image)} alt={`${shop.name} photograph`} />
                <figcaption>Shop photograph</figcaption>
              </figure>
            )}
          </div>
        )}
        <div className="application-detail-grid">
          <section>
            <h3>Applicant information</h3>
            <dl className="admin-record-details">
              <div><dt>Name</dt><dd>{shop.owner.name}</dd></div>
              <div><dt>Email</dt><dd>{shop.owner.email}</dd></div>
              <div><dt>Phone</dt><dd>{shop.owner.phone || "Not provided"}</dd></div>
              <div><dt>Address</dt><dd>{shop.owner.address || "Not provided"}</dd></div>
              <div><dt>Account role</dt><dd>{shop.owner.role}</dd></div>
              <div><dt>Account status</dt><dd>{shop.owner.active ? "Active" : "Suspended"}</dd></div>
              <div><dt>Registered</dt><dd>{shop.owner.createdAt.toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}</dd></div>
            </dl>
          </section>
          <section>
            <h3>Business information</h3>
            <dl className="admin-record-details">
              <div><dt>Shop name</dt><dd>{shop.name}</dd></div>
              <div><dt>Business category</dt><dd>{shop.businessCategory || "Not provided"}</dd></div>
              <div><dt>Contact</dt><dd>{shop.contact || "Not provided"}</dd></div>
              <div><dt>Region</dt><dd>{shop.region || "Not provided"}</dd></div>
              <div><dt>Destination</dt><dd>{shop.destination || "Not provided"}</dd></div>
              <div><dt>Business address</dt><dd>{shop.address || "Not provided"}</dd></div>
              <div><dt>Coordinates</dt><dd>{shop.latitude !== null && shop.longitude !== null ? `${shop.latitude}, ${shop.longitude}` : "Not provided"}</dd></div>
            </dl>
          </section>
        </div>
        <section className="application-description">
          <h3>Submitted description</h3>
          <p>{shop.description || "No description provided."}</p>
        </section>
        <section className="application-review-history">
          <h3>Review history</h3>
          {shop.reviews.length ? shop.reviews.map((review) => (
            <p key={review.id}>
              {review.createdAt.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })}
              {" · "}{review.status}{review.feedback ? ` · ${review.feedback}` : ""}
            </p>
          )) : <p>No decisions have been recorded.</p>}
        </section>
        {shop.status === "PENDING" && (
          <div className="application-details-actions">
            <Moderate id={shop.id} kind="application" />
          </div>
        )}
      </section>
    </section>
  );
}
