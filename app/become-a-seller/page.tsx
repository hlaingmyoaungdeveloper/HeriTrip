import Link from "next/link";
import { pageUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Intro } from "@/components/catalog";
import { Action, Field } from "@/components/forms";
export default async function Apply() {
  const u = await pageUser("/become-a-seller"),
    shop = await db.shop.findUnique({ where: { ownerId: u.id } });
  return (
    <section className="wrap page narrow stack">
      <Intro kicker="Local makers" title="Become a seller">
        Tell the HeriTrip team about your workshop and the crafts you make.
      </Intro>
      {shop && (
        <div className="panel">
          <b>
            {shop.status === "PENDING"
              ? "Seller application submitted"
              : `Application ${shop.status.toLowerCase()}`}
          </b>
          {shop.status === "PENDING" && (
            <p>
              Your shop is awaiting administrator review. Seller access becomes
              available after approval.
            </p>
          )}
          <p>{shop.feedback}</p>
          {shop.status === "APPROVED" && (
            <Link className="text-link" href="/seller">
              Open seller dashboard
            </Link>
          )}
        </div>
      )}
      {(u.role === "TOURIST" || u.role === "SELLER") &&
        (!shop || shop.status === "REJECTED") && (
        <Action
          path="apply"
          label="Submit application"
          className="panel form"
          success="Application submitted for review."
          cancelLabel="Cancel"
          cancelHref="/account"
        >
          <p>
            {u.name} · {u.email}
          </p>
          <Field name="region" label="Region" value={shop?.region} />
          <Field name="name" label="Shop name" value={shop?.name} />
          <Field
            name="contact"
            label="Business email or phone"
            value={shop?.contact}
          />
          <Field
            name="description"
            type="textarea"
            label="About your work"
            value={shop?.description}
          />
        </Action>
      )}
    </section>
  );
}
