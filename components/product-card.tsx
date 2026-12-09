"use client";

import Link from "next/link";
import { LoaderCircle, ShoppingCart } from "lucide-react";
import type { Product, Shop } from "@prisma/client";
import { mmk } from "@/lib/catalog";
import { optimizedImageSource } from "@/lib/images";
import { SaveButton } from "./save-button";
import { useCartSelection } from "./cart-selection";

export function ProductCard({
  product,
  signedIn = false,
  saved = false,
}: {
  product: Product & {
    shop: Pick<Shop, "name" | "demo">;
    origin?: { name: string } | null;
  };
  signedIn?: boolean;
  saved?: boolean;
}) {
  const { addProduct, addingProductId } = useCartSelection();
  const href = "/marketplace/" + product.id;

  return (
    <>
      <article className="card product-card">
        <div className="card-photo">
          <Link href={href} prefetch={false} aria-label={"View " + product.name}>
            {product.image ? (
              <img
                src={optimizedImageSource(product.image)}
                alt={product.name}
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="placeholder">
                <ShoppingCart size={32} />
                <span>Photo coming soon</span>
              </div>
            )}
          </Link>
          {signedIn && (
            <SaveButton
              productId={product.id}
              initialSaved={saved}
              signedIn={signedIn}
            />
          )}
          <span className="badge">{product.category}</span>
        </div>
        <div className="card-body">
          <span className="meta">
            {product.shop.demo ? "Demo shop · " : ""}
            {product.shop.name}
          </span>
          <Link href={href} prefetch={false}>
            <h3 title={product.name}>{product.name}</h3>
          </Link>
          <p className="product-origin">{product.origin?.name || "Origin unspecified"}</p>
          <div className="row spread product-card-price">
            <b>{mmk(product.price)}</b>
            <small className={product.stock ? "stock-in" : "stock-out"}>
              {product.stock ? "In stock" : "Sold out"}
            </small>
          </div>
          {product.stock > 0 &&
            (signedIn ? (
              <button
                type="button"
                className="button product-cart-button"
                disabled={addingProductId !== null}
                aria-busy={addingProductId === product.id}
                onClick={() =>
                  addProduct({
                    id: product.id,
                    name: product.name,
                    price: product.price,
                    image: product.image,
                    stock: product.stock,
                    shop: { name: product.shop.name },
                  })
                }
              >
                {addingProductId === product.id ? (
                  <LoaderCircle className="button-spinner" size={17} aria-hidden="true" />
                ) : (
                  <ShoppingCart size={17} />
                )}
                {addingProductId === product.id ? "Adding…" : "Add to cart"}
              </button>
            ) : (
              <Link className="button product-cart-button" href={"/sign-in?next=" + href}>
                Sign in to add
              </Link>
            ))}
        </div>
      </article>
    </>
  );
}
