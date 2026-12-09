import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro, Empty } from "@/components/catalog";
import { Moderate } from "@/components/moderate";
import { SearchBar } from "@/components/search-bar";
export default async function Applications({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; searchApplied?: string }>;
}) {
  await pageUser("/admin/applications", "ADMIN");
  const q = await searchParams;
  const term = q.q?.slice(0, 160) || "";
  const rows = await db.shop.findMany({
    where: {
      OR: [
        { name: { contains: term } },
        { owner: { name: { contains: term } } },
      ],
    },
    include: {
      reviews: { orderBy: { id: "desc" } },
      owner: { select: { name: true } },
    },
  });
  return (
    <section className="wrap page narrow stack">
      <Intro title="Seller applications" />
      <SearchBar
        key={JSON.stringify(q)}
        action="/admin/applications"
        label="Search applications"
        placeholder="Shop or owner name"
        defaultValue={term}
        showClear={q.searchApplied === "1"}
      />
      {!rows.length && <Empty>No applications await review.</Empty>}
      {rows.map((s) => (
        <div className="panel stack" key={s.id}>
          <h2>{s.name}</h2>
          <p>
            {s.owner.name} · {s.contact}
          </p>
          <p>{s.description}</p>
          <p>
            {[s.businessCategory, s.address, s.region]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <b>{s.status}</b>
          <details>
            <summary>Application history</summary>
            {s.reviews.length ? (
              s.reviews.map((r) => (
                <p key={r.id}>
                  {r.createdAt.toISOString().slice(0, 10)} · {r.status}{" "}
                  {r.feedback}
                </p>
              ))
            ) : (
              <p>No recorded decisions.</p>
            )}
          </details>
          {s.status === "PENDING" && <Moderate id={s.id} kind="application" />}
        </div>
      ))}
    </section>
  );
}
