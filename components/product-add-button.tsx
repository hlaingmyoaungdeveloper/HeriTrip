"use client";

import { ShoppingCart } from "lucide-react";
import type { CartDrawerProduct } from "./cart-drawer";
import { useCartSelection } from "./cart-selection";

export function ProductAddButton({
  product,
}: {
  product: CartDrawerProduct;
}) {
  const { addProduct } = useCartSelection();
  return (
    <button type="button" className="button" onClick={() => addProduct(product)}>
      <ShoppingCart size={17} />
      Add to cart
    </button>
  );
}
