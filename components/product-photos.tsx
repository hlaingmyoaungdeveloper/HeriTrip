import { galleryPhotos } from "@/lib/gallery";
import type { Product } from "@prisma/client";
import { Photo } from "./catalog";
import { Gallery } from "./gallery";

export function ProductPhotos({
  product,
}: {
  product: Pick<Product, "image" | "name" | "gallery">;
}) {
  const photos = galleryPhotos(product.gallery);
  if (product.image)
    photos.unshift({
      src: product.image,
      alt: product.name,
      credit: product.image.startsWith("/crafts/")
        ? "AI-generated demo product image"
        : "",
      creditUrl: "",
    });
  return photos.length ? (
    <Gallery photos={photos} />
  ) : (
    <div className="detail-image">
      <Photo alt={product.name} />
    </div>
  );
}
