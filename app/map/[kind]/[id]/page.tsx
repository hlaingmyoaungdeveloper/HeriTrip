import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Intro } from "@/components/catalog";
export default async function MapPage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind, id } = await params;
  const place =
    kind === "destination"
      ? await db.destination.findFirst({
          where: { slug: id, status: "PUBLISHED" },
        })
      : kind === "shop"
        ? await db.shop.findFirst({
            where: {
              id,
              status: "APPROVED",
              owner: { active: true, role: "SELLER" },
            },
          })
        : null;
  if (!place || place.latitude === null || place.longitude === null) notFound();
  const { latitude: y, longitude: x } = place;
  const query = new URLSearchParams({
    bbox: [x - 0.015, y - 0.01, x + 0.015, y + 0.01].join(","),
    layer: "mapnik",
    marker: y + "," + x,
  });
  return (
    <section className="wrap page stack">
      <Intro title={place.name}>
        {"summary" in place ? place.summary : place.description}
      </Intro>
      <iframe
        title={"Interactive map of " + place.name}
        className="location-map"
        src={"https://www.openstreetmap.org/export/embed.html?" + query}
      />
      <div className="row">
        <a
          className="text-link"
          href={
            "https://www.openstreetmap.org/?mlat=" +
            y +
            "&mlon=" +
            x +
            "#map=16/" +
            y +
            "/" +
            x
          }
        >
          Open in OpenStreetMap
        </a>
        <Link
          className="button secondary"
          href={(kind === "shop" ? "/shops/" : "/explore/") + id}
        >
          View details
        </Link>
      </div>
    </section>
  );
}
