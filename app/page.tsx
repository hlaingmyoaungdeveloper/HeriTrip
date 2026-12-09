import Link from "next/link";
import { Compass, ArrowRight, Store, Languages, Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { PlaceCard, Empty } from "@/components/catalog";
import { Hero } from "@/components/hero";

export default async function Home() {
  const destinations = await db.destination.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { id: "asc" },
    take: 3,
  });
  return (
    <>
      <Hero
        slides={destinations.map(({ name, slug, region, image, alt }) => ({
          name,
          slug,
          region,
          image,
          alt,
        }))}
      />
      <section className="wrap section">
        <div className="section-head">
          <div>
            <div className="eyebrow">
              <Compass size={15} />
              Heritage atlas
            </div>
            <h2>Featured destinations</h2>
          </div>
          <Link className="text-link" href="/explore">
            View all places <ArrowRight size={16} />
          </Link>
        </div>
        <div className="grid cards">
          {destinations.map((place) => (
            <PlaceCard key={place.id} place={place} />
          ))}
        </div>
        {!destinations.length && (
          <Empty>Heritage destinations will appear here when published.</Empty>
        )}
      </section>
      <section className="field-tools">
        <div className="wrap tools-grid">
          {[
            [
              Sparkles,
              "AI Guide",
              "Ask about the places in the heritage atlas.",
              "/guide",
            ],
            [
              Languages,
              "Translation",
              "Find the Burmese words for your journey.",
              "/translation",
            ],
            [
              Store,
              "Become a seller",
              "Share your handmade work with visitors.",
              "/become-a-seller",
            ],
          ].map(([Icon, title, description, href]) => {
            const Symbol = Icon as typeof Compass;
            return (
              <Link key={String(href)} href={String(href)}>
                <Symbol size={23} />
                <h3>{String(title)}</h3>
                <p>{String(description)}</p>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
