import Link from "next/link";
import { db } from "@/lib/db";
import { places, param, type Query } from "@/lib/catalog";
import { PlaceCard, Intro, Empty } from "@/components/catalog";
import { Filters } from "@/components/search";
export default async function Explore({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const q = await searchParams;
  const [result, options] = await Promise.all([
    places(q),
    db.destination.findMany({
      where: { status: "PUBLISHED" },
      select: { region: true, category: true },
      distinct: ["region", "category"],
    }),
  ]);
  const href = (p: number) => {
    const params = new URLSearchParams({
      q: param(q, "q"),
      region: param(q, "region"),
      category: param(q, "category"),
      page: String(p),
    });
    if (param(q, "searchApplied") === "1")
      params.set("searchApplied", "1");
    return "/explore?" + params;
  };
  return (
    <section className="wrap page">
      <Intro kicker="Heritage atlas" title="Explore Myanmar">
        Discover the histories and living traditions of Myanmar’s sacred places.
      </Intro>
      <Filters
        action="/explore"
        query={q}
        regions={[...new Set(options.map((r) => r.region))]}
        categories={[...new Set(options.map((r) => r.category))]}
        placeholder="Search destinations"
      />
      {result.count ? (
        <div className="grid cards">
          {result.rows.map((place) => (
            <PlaceCard key={place.id} place={place} />
          ))}
        </div>
      ) : (
        <Empty>
          No destinations match your search. Try another name or region.
        </Empty>
      )}
      <nav className="pagination" aria-label="Destination pages">
        {result.page > 1 && (
          <Link className="text-link" href={href(result.page - 1)}>
            Previous
          </Link>
        )}
        <small>
          Page {result.page} of {result.pages}
        </small>
        {result.page < result.pages && (
          <Link className="text-link" href={href(result.page + 1)}>
            Next
          </Link>
        )}
      </nav>
    </section>
  );
}
