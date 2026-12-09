"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { post } from "./forms";
import { notifyCartState } from "@/lib/cart-events";
import {
  type CartDrawerProduct,
  type CartSelectionItem,
} from "./cart-drawer";

type CartSelectionContextValue = {
  addProduct: (product: CartDrawerProduct) => Promise<void>;
  addingProductId: string | null;
};

const CartSelectionContext = createContext<CartSelectionContextValue | null>(
  null,
);

export function CartSelectionProvider({
  children,
  initialItems = [],
}: {
  children: ReactNode;
  initialItems?: CartSelectionItem[];
}) {
  const [items, setItems] = useState<CartSelectionItem[]>(initialItems);
  const initialItemsKey = JSON.stringify(initialItems);
  const appliedInitialKey = useRef(initialItemsKey);
  const localCartRevision = useRef(0);
  const syncedCartRevision = useRef(0);
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const submissionLock = useRef(false);

  useEffect(() => {
    function sync(event: Event) {
      const next = (event as CustomEvent<{ items?: CartSelectionItem[] }>).detail
        ?.items;
      if (Array.isArray(next)) {
        localCartRevision.current += 1;
        setItems(next);
      }
    }
    window.addEventListener("cart-items-change", sync);
    return () => window.removeEventListener("cart-items-change", sync);
  }, []);
  useEffect(() => {
    if (initialItemsKey === appliedInitialKey.current) return;
    appliedInitialKey.current = initialItemsKey;
    if (localCartRevision.current === syncedCartRevision.current) {
      setItems(initialItems);
      syncedCartRevision.current = localCartRevision.current;
    }
  }, [initialItems, initialItemsKey]);

  const addProduct = useCallback(async (product: CartDrawerProduct) => {
    if (submissionLock.current) return;
    submissionLock.current = true;
    setAddingProductId(product.id);
    try {
      const result = await post("cart", {
        productId: product.id,
        quantity: 1,
        mode: "add",
      });
      const existing = items.find((item) => item.id === product.id);
      const next = !existing
        ? [...items, { ...product, quantity: 1 }]
        : items.map((item) =>
            item.id === product.id
              ? {
                  ...item,
                  quantity: Math.min(
                    Math.min(50, item.stock),
                    item.quantity + 1,
                  ),
                }
              : item,
          );
      setItems(next);
      notifyCartState(next, result.count);
      window.dispatchEvent(
        new CustomEvent("app-toast", {
          detail: { message: `${product.name} added to cart.`, type: "success" },
        }),
      );
    } catch (e) {
      window.dispatchEvent(
        new CustomEvent("app-toast", {
          detail: {
            message: e instanceof Error ? e.message : "Could not add this item.",
            type: "error",
          },
        }),
      );
    } finally {
      submissionLock.current = false;
      setAddingProductId(null);
    }
  }, [items]);


  const value = useMemo(
    () => ({ addProduct, addingProductId }),
    [addProduct, addingProductId],
  );

  return (
    <CartSelectionContext.Provider value={value}>
      {children}
    </CartSelectionContext.Provider>
  );
}

export function useCartSelection() {
  const value = useContext(CartSelectionContext);
  if (!value)
    throw new Error("useCartSelection must be used inside CartSelectionProvider.");
  return value;
}
