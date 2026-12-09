"use client";

import {
  LoaderCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { Money } from "./currency-provider";
import { optimizedImageSource } from "@/lib/images";

export type CartDrawerProduct = {
  id: string;
  name: string;
  price: number;
  image: string | null;
  stock: number;
  shop: { name: string };
};

export type CartSelectionItem = CartDrawerProduct & { quantity: number };

export function CartDrawer({
  open,
  items,
  error,
  busy,
  onClose,
  onCancel,
  onContinue,
  onConfirm,
  onQuantity,
  onRemove,
}: {
  open: boolean;
  items: CartSelectionItem[];
  error: string;
  busy: boolean;
  onClose: () => void;
  onCancel: () => void;
  onContinue: () => void;
  onConfirm: () => void;
  onQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
}) {
  const drawer = useRef<HTMLElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const selectedQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    previousFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    document.body.classList.add("cart-panel-open");
    drawer.current?.focus();
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.classList.remove("cart-panel-open");
      window.removeEventListener("keydown", onKeyDown);
      if (previousFocus.current?.isConnected) previousFocus.current.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="cart-panel-shell" role="presentation">
      <aside
        ref={drawer}
        className="cart-drawer"
        role="complementary"
        aria-labelledby="cart-drawer-title"
        tabIndex={-1}
      >
        <header className="drawer-header">
          <div>
            <span className="eyebrow">Pending selection · {selectedQuantity}</span>
            <h2 id="cart-drawer-title">Shopping cart</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close cart drawer"
          >
            <X size={20} />
          </button>
        </header>
        {items.length ? (
          <div className="drawer-items">
            {items.map((item) => (
              <article className="drawer-product" key={item.id}>
                {item.image ? (
                  <img src={optimizedImageSource(item.image)} alt="" />
                ) : (
                  <div className="drawer-image-placeholder">
                    <ShoppingBag size={24} />
                  </div>
                )}
                <div className="drawer-item-content">
                  <h3>{item.name}</h3>
                  <p>{item.shop.name}</p>
                  <b><Money amount={item.price} /></b>
                  <div className="drawer-item-controls">
                    <div className="quantity-control" aria-label={`Quantity for ${item.name}`}>
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={busy || item.quantity <= 1}
                        onClick={() => onQuantity(item.id, item.quantity - 1)}
                      >
                        <Minus size={14} />
                      </button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={busy || item.quantity >= Math.min(50, item.stock)}
                        onClick={() => onQuantity(item.id, item.quantity + 1)}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="remove-selection"
                      aria-label={`Remove ${item.name}`}
                      disabled={busy}
                      onClick={() => onRemove(item.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <strong className="drawer-item-subtotal">
                  <Money amount={item.price * item.quantity} />
                </strong>
              </article>
            ))}
            <button type="button" className="continue-browsing" onClick={onContinue}>
              Continue browsing
            </button>
          </div>
        ) : (
          <div className="drawer-empty">
            <ShoppingBag size={28} />
            <p>No products selected yet.</p>
            <button type="button" className="button secondary" onClick={onContinue}>
              Continue shopping
            </button>
          </div>
        )}
        {error && <p className="error drawer-error" role="alert">{error}</p>}
        <footer className="drawer-footer">
          <div className="drawer-subtotal">
            <span>{selectedQuantity} item{selectedQuantity === 1 ? "" : "s"} · Subtotal</span>
            <b><Money amount={subtotal} /></b>
          </div>
          <p>Shipping is arranged by each seller. No shipping fee is charged here.</p>
          <button
            type="button"
            className="button drawer-confirm"
            onClick={onConfirm}
            disabled={busy || !items.length}
            aria-busy={busy}
          >
            {busy && <LoaderCircle className="button-spinner" size={16} aria-hidden="true" />}
            Confirm &amp; checkout
          </button>
          <button
            type="button"
            className="button drawer-cancel"
            onClick={onCancel}
            disabled={busy}
          >
            Keep cart
          </button>
        </footer>
      </aside>
    </div>
  );
}
