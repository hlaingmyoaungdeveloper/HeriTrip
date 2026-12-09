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
import { useRouter } from "next/navigation";
import { post } from "./forms";
import { notifyCartState } from "@/lib/cart-events";
import {
  CartDrawer,
  type CartDrawerProduct,
  type CartSelectionItem,
} from "./cart-drawer";

type CartSelectionContextValue = {
  addProduct: (product: CartDrawerProduct) => void;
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
  const router = useRouter();
  const [items, setItems] = useState<CartSelectionItem[]>(initialItems);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submissionLock = useRef(false);

  useEffect(() => {
    function sync(event: Event) {
      const next = (event as CustomEvent<{ items?: CartSelectionItem[] }>).detail
        ?.items;
      if (Array.isArray(next)) setItems(next);
    }
    window.addEventListener("cart-items-change", sync);
    return () => window.removeEventListener("cart-items-change", sync);
  }, []);

  const addProduct = useCallback(async (product: CartDrawerProduct) => {
    if (submissionLock.current) return;
    submissionLock.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await post("cart", {
        productId: product.id,
        quantity: 1,
        mode: "add",
      });
      setItems((current) => {
        const existing = current.find((item) => item.id === product.id);
        const next = !existing
          ? [...current, { ...product, quantity: 1 }]
          : current.map((item) =>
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
        notifyCartState(next, result.count);
        return next;
      });
      window.dispatchEvent(
        new CustomEvent("app-toast", {
          detail: { message: `${product.name} added to cart.`, type: "success" },
        }),
      );
      setOpen(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add this item.");
      setOpen(true);
    } finally {
      submissionLock.current = false;
      setBusy(false);
    }
  }, []);

  const onClose = useCallback(() => setOpen(false), []);
  const onCancel = useCallback(() => {
    if (busy) return;
    setError("");
    setOpen(false);
  }, [busy]);
  const onContinue = useCallback(() => {
    setOpen(false);
    setError("");
  }, []);
  const onQuantity = useCallback(async (id: string, quantity: number) => {
    const item = items.find((row) => row.id === id);
    if (!item) return;
    const next = Math.max(1, Math.min(50, item.stock, quantity));
    setBusy(true);
    setError("");
    try {
      const result = await post("cart", { productId: id, quantity: next, mode: "set" });
      const updated = items.map((row) =>
        row.id === id ? { ...row, quantity: next } : row,
      );
      setItems(updated);
      notifyCartState(updated, result.count);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update quantity.");
    } finally {
      setBusy(false);
    }
  }, [items]);
  const onRemove = useCallback(async (id: string) => {
    setBusy(true);
    setError("");
    try {
      const result = await post("cart", { productId: id, quantity: 0, mode: "set" });
      const updated = items.filter((item) => item.id !== id);
      setItems(updated);
      notifyCartState(updated, result.count);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove this item.");
    } finally {
      setBusy(false);
    }
  }, []);

  const onConfirm = useCallback(async () => {
    if (submissionLock.current || !items.length) return;
    if (
      items.some(
        (item) =>
          !Number.isInteger(item.quantity) ||
          item.quantity < 1 ||
          item.quantity > Math.min(50, item.stock),
      )
    ) {
      setError("Check product quantities before continuing.");
      return;
    }
    submissionLock.current = true;
    setBusy(true);
    setError("");
    try {
      window.dispatchEvent(
        new CustomEvent("app-toast", {
          detail: { message: "Your cart is ready for checkout.", type: "success" },
        }),
      );
      setOpen(false);
      router.push("/checkout");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update your cart.");
    } finally {
      submissionLock.current = false;
      setBusy(false);
    }
  }, [items, router]);

  const value = useMemo(() => ({ addProduct }), [addProduct]);

  return (
    <CartSelectionContext.Provider value={value}>
      {children}
      <CartDrawer
        open={open}
        items={items}
        error={error}
        busy={busy}
        onClose={onClose}
        onCancel={onCancel}
        onContinue={onContinue}
        onConfirm={onConfirm}
        onQuantity={onQuantity}
        onRemove={onRemove}
      />
    </CartSelectionContext.Provider>
  );
}

export function useCartSelection() {
  const value = useContext(CartSelectionContext);
  if (!value)
    throw new Error("useCartSelection must be used inside CartSelectionProvider.");
  return value;
}
