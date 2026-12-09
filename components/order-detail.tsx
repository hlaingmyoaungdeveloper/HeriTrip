import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { transitions } from "@/lib/orders";
import { mmk } from "@/lib/catalog";
import { Action, Field } from "./forms";
import { Intro } from "./catalog";
import { StatusBadge } from "./status-badge";
import { optimizedImageSource } from "@/lib/images";
export async function OrderDetail({
  id,
  mode,
}: {
  id: string;
  mode: "buyer" | "seller" | "admin";
}) {
  const path = mode === "buyer" ? "/orders" : "/" + mode + "/orders";
  const u = await pageUser(
    path + "/" + id,
    mode === "seller" ? "SELLER" : mode === "admin" ? "ADMIN" : undefined,
  );
  const scope =
    mode === "buyer"
      ? { userId: u.id }
      : mode === "seller"
        ? { shop: { ownerId: u.id, status: "APPROVED" as const } }
        : {};
  const o = await db.order.findFirst({
    where: { id, ...scope },
    include: {
      shop: { select: { name: true } },
      user: { select: { name: true, email: true } },
      items: {
        include: {
          product: { select: { image: true } },
        },
      },
      history: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
    },
  });
  if (!o) notFound();
  const next = transitions[o.status];
  return (
    <article className="wrap page narrow stack">
      <Link href={path} className="text-link">
        Back to orders
      </Link>
      <Intro kicker={o.shop.name} title={"Order " + id.slice(-8).toUpperCase()}>
        <span className="order-intro-status"><StatusBadge status={o.status} /> · Cash on delivery</span>
      </Intro>
      <section className="panel">
        <h2>Items</h2>
        {o.items.map((i) => (
          <div className="row spread line order-detail-item" key={i.id}>
            <span className="order-product">
              {i.product.image && (
                <img src={optimizedImageSource(i.product.image)} alt="" />
              )}
              <span>{i.name} · {mmk(i.price)} × {i.quantity}</span>
            </span>
            <b>{mmk(i.quantity * i.price)}</b>
          </div>
        ))}
        <div className="row spread line total">
          <b>Total</b>
          <b>{mmk(o.total)}</b>
        </div>
      </section>
      <section className="panel stack">
        <h2>Delivery</h2>
        <p>
          Payment ·{" "}
          {o.status === "CANCELLED"
            ? "Cancelled"
            : "Cash on delivery · collection unverified"}
        </p>
        <p>
          {o.recipient}
          <br />
          {o.phone}
          <br />
          {o.address}
        </p>
      </section>
      <section className="panel">
        <h2>Status history</h2>
        {o.history.map((h) => (
          <div className="row spread line" key={h.id}>
            <span>{h.status}</span>
            <time dateTime={h.createdAt.toISOString()}>
              {h.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC
            </time>
          </div>
        ))}
      </section>
      {mode === "admin" && (
        <p>
          Buyer · {o.user.name} · {o.user.email}
        </p>
      )}
      {mode === "admin" && next.includes("CANCELLED") && (
        <Action
          path="admin/cancel-order"
          label="Cancel order"
          confirmation="Cancel this order and restore its stock?"
          data={{ id }}
        />
      )}
      {mode === "buyer" && next.includes("CANCELLED") && (
        <Action
          path="order/status"
          label="Cancel order"
          quiet
          data={{ id, status: "CANCELLED" }}
        />
      )}
      {mode === "seller" && !!next.length && (
        <Action
          path="seller/order"
          className="panel form"
          label="Update status"
          data={{ id }}
        >
          <Field
            key={o.status}
            label="Next status"
            name="status"
            choices={next}
            value={next[0]}
          />
        </Action>
      )}
    </article>
  );
}
