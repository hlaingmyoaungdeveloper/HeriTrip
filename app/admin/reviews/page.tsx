import { pageUser } from "@/lib/auth";
import Link from "next/link";
import { db } from "@/lib/db";
import { Moderate } from "@/components/moderate";
export default async function Reviews() {
  await pageUser("/admin/reviews", "ADMIN");
  const [shops, products, places, history] = await Promise.all([
    db.shop.findMany({
      where: { status: "PENDING" },
      include: { owner: { select: { name: true, email: true } } },
    }),
    db.product.findMany({
      where: { status: "PENDING" },
      include: { shop: { select: { name: true } } },
    }),
    db.destination.findMany({ where: { status: "DRAFT" } }),
    db.moderationDecision.findMany({
      orderBy: { id: "desc" },
      include: { reviewer: { select: { name: true } } },
    }),
  ]);
  const pending = [
    ...shops.map((s) => ({
      kind: "application" as const,
      id: s.id,
      title: s.name,
      detail: [s.owner.name, s.owner.email, s.description, s.contact].join(
        " · ",
      ),
    })),
    ...products.map((p) => ({
      kind: "listing" as const,
      id: p.id,
      title: p.name,
      detail: p.shop.name + " · " + p.description,
    })),
    ...places.map((d) => ({
      kind: "heritage" as const,
      id: d.id,
      title: d.name,
      detail: [d.summary, d.history, d.culture, d.source].join(" · "),
    })),
  ];
  return (
    <section className="wrap page stack">
      <h1>Content review</h1>
      <h2>Pending review</h2>
      {!pending.length && <p>No submissions await review.</p>}
      {pending.map((v) => (
        <article className="panel stack" key={v.kind + v.id}>
          <small>{v.kind}</small>
          <h3>{v.title}</h3>
          <p>{v.detail}</p>
          <Moderate id={v.id} kind={v.kind} />
        </article>
      ))}
      <h2>Decision history</h2>
      {!history.length && <p>No decisions recorded yet.</p>}
      {history.map((r) => (
        <article key={r.id} className="panel">
          <b>
            {r.title} · {r.status}
          </b>
          <p>
            {r.kind} · {r.reviewer.name} ·{" "}
            {r.createdAt.toISOString().slice(0, 16)} UTC
          </p>
          {r.feedback && <p>{r.feedback}</p>}
        </article>
      ))}
      <Link href="/admin/applications">Application history</Link>
    </section>
  );
}
