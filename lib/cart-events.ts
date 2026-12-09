import type { CartSelectionItem } from "@/components/cart-drawer";

export function notifyCartState(items: CartSelectionItem[], count: number) {
  window.dispatchEvent(
    new CustomEvent("cart-count-change", { detail: { count } }),
  );
  window.dispatchEvent(
    new CustomEvent("cart-items-change", { detail: { items } }),
  );
}
