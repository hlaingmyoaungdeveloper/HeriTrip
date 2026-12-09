import { notFound } from "next/navigation";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { Intro, Photo } from "@/components/catalog";
import { Action } from "@/components/forms";
import { Gallery } from "@/components/gallery";
import { galleryPhotos } from "@/lib/gallery";
export default async function Destination({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [place, u] = await Promise.all([
    db.destination.findFirst({ where: { slug, status: "PUBLISHED" } }),
    currentUser(),
  ]);
  if (!place) notFound();
  const favorite =
    u &&
    (await db.favorite.findUnique({
      where: {
        userId_destinationId: { userId: u.id, destinationId: place.id },
      },
    }));
  return (
    <article className="wrap page">
      <Link className="text-link" href="/explore">
        All destinations
      </Link>
      <Intro
        kicker={place.region + " Region · " + place.category}
        title={place.name}
      >
        {place.summary}
      </Intro>
      <div className="split">
        {place.image || galleryPhotos(place.gallery).length ? (
          <Gallery
            photos={[
              ...(place.image
                ? [
                    {
                      src: place.image,
                      alt: place.alt || place.name,
                      credit: place.credit || "",
                      creditUrl: place.creditUrl || "",
                    },
                  ]
                : []),
              ...galleryPhotos(place.gallery),
            ]}
          />
        ) : (
          <div className="detail-image">
            <Photo alt={place.name} />
          </div>
        )}
        <div className="stack">
          <h2>History</h2>
          <p>{place.history}</p>
          <h2>Cultural context</h2>
          <p>{place.culture}</p>
          <a className="text-link" href={place.source}>
            Read the historical source
          </a>
          <div className="row">
            {u ? (
              <Action
                path="favorite"
                data={{ destinationId: place.id, save: !favorite }}
                label={favorite ? "Remove from saved" : "Save place"}
                success={
                  favorite ? "Removed from saved places." : "Place saved."
                }
              />
            ) : (
              <Link className="button" href={"/sign-in?next=/explore/" + slug}>
                Sign in to save
              </Link>
            )}
            {place.latitude !== null && place.longitude !== null && (
              <a
                className="button secondary"
                href={"/map/destination/" + place.slug}
              >
                <MapPin size={16} />
                View map
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
