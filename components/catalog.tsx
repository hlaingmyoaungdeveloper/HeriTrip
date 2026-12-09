import type { Destination } from "@prisma/client";
import { ArrowUpRight, MapPin, ImageIcon } from "lucide-react";
import Link from "next/link";
import { galleryPhotos } from "@/lib/gallery";
import { optimizedImageSource } from "@/lib/images";
import { Text } from "./language-provider";

export function Photo({ src, alt }: { src?: string | null; alt: string }) {
  return src ? (
    <img
      src={optimizedImageSource(src)}
      alt={alt}
      loading="lazy"
      decoding="async"
    />
  ) : (
    <div className="placeholder">
      <ImageIcon size={32} />
      <span><Text id="common.photoSoon" /></span>
    </div>
  );
}
export function PlaceCard({ place }: { place: Destination }) {
  const preview = galleryPhotos(place.gallery)[0];
  return (
    <article className="card place-card">
      <Link href={"/explore/" + place.slug} prefetch={false}>
        <div className="card-photo">
          <Photo
            src={preview?.src || place.image}
            alt={preview?.alt || place.alt || place.name}
          />
          <span className="badge">{place.category}</span>
        </div>
        <div className="card-body">
          <span className="meta">
            <MapPin size={14} />
            {place.region} Region
          </span>
          <div className="card-title">
            <h3>{place.name}</h3>
            <ArrowUpRight size={19} />
          </div>
          <p>{place.summary}</p>
          <span className="text-link"><Text id="common.viewDetails" /></span>
        </div>
      </Link>
      {place.latitude !== null && place.longitude !== null && (
        <Link
          className="card-action text-link"
          href={"/map/destination/" + place.slug}
          prefetch={false}
        >
          <MapPin size={15} />
          <Text id="common.viewMap" />
        </Link>
      )}
    </article>
  );
}
export { ProductCard } from "./product-card";
export function Intro({
  kicker,
  title,
  children,
}: {
  kicker?: React.ReactNode;
  title: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="intro">
      {kicker && <div className="eyebrow">{kicker}</div>}
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="empty">{children}</div>;
}
