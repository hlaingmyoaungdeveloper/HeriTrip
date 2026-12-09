"use client";

import { LoaderCircle, ShoppingCart } from "lucide-react";
import type { CartDrawerProduct } from "./cart-drawer";
import { useCartSelection } from "./cart-selection";

export function ProductAddButton({
  product,
}: {
  product: CartDrawerProduct;
}) {
  const { addProduct, addingProductId } = useCartSelection();
  return (
    <button
      type="button"
      className="button"
      disabled={addingProductId !== null}
      aria-busy={addingProductId === product.id}
      onClick={() => addProduct(product)}
    >
      {addingProductId === product.id ? (
        <LoaderCircle className="button-spinner" size={17} aria-hidden="true" />
      ) : (
        <ShoppingCart size={17} />
      )}
      {addingProductId === product.id ? "Adding…" : "Add to cart"}
    </button>
  );
}
