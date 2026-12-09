"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useState } from "react";
import type { CartRows } from "@/lib/orders";
import { Money } from "./currency-provider";
import { optimizedImageSource } from "@/lib/images";
import { post } from "./forms";
import { notifyCartState } from "@/lib/cart-events";

export function CartWorkspace({ initialRows }: { initialRows: CartRows }) {
  const [rows, setRows] = useState(initialRows);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const totalQuantity = rows.reduce((sum, row) => sum + row.quantity, 0);
  const subtotal = rows.reduce(
    (sum, row) => sum + row.quantity * row.product.price,
    0,
  );
  const allAvailable = rows.every(
    (row) =>
      row.product.status === "APPROVED" &&
      row.product.shop.status === "APPROVED" &&
      row.product.shop.owner.active &&
      row.product.shop.owner.role === "SELLER" &&
      row.quantity <= row.product.stock,
  );

  async function update(productId: string, quantity: number) {
    if (busy) return;
    setBusy(productId);
    setError("");
    try {
      const result = await post("cart", {
        productId,
        quantity,
        mode: "set",
      });
      const updated =
        quantity === 0
          ? rows.filter((row) => row.productId !== productId)
          : rows.map((row) =>
              row.productId === productId ? { ...row, quantity } : row,
            );
      setRows(updated);
      notifyCartState(
        updated.map((row) => ({
          id: row.product.id,
          name: row.product.name,
          price: row.product.price,
          image: row.product.image,
          stock: row.product.stock,
          shop: { name: row.product.shop.name },
          quantity: row.quantity,
        })),
        result.count,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update your cart.");
    } finally {
      setBusy(null);
    }
  }

  if (!rows.length)
    return (
      <div className="cart-empty panel">
        <ShoppingBag size={36} />
        <h2>Your cart is empty</h2>
        <p>Find something handmade to bring home from Myanmar.</p>
        <Link className="button" href="/marketplace">
          Continue shopping
        </Link>
      </div>
    );

  return (
    <div className="cart-workspace">
      <div className="cart-items stack">
        {rows.map((row) => {
          const itemBusy = busy === row.productId;
          const maximum = Math.min(50, row.product.stock);
          const available =
            row.product.status === "APPROVED" &&
            row.product.shop.status === "APPROVED" &&
            row.product.shop.owner.active &&
            row.product.shop.owner.role === "SELLER" &&
            row.quantity <= row.product.stock;
          return (
            <article className="cart-line panel" key={row.productId}>
              <Link
                className="cart-line-image"
                href={"/marketplace/" + row.productId}
                aria-label={"View " + row.product.name}
              >
                {row.product.image ? (
                  <img
                    src={optimizedImageSource(row.product.image)}
                    alt=""
                  />
                ) : (
                  <ShoppingBag size={26} />
                )}
              </Link>
              <div className="cart-line-info">
                <span className="meta">{row.product.shop.name}</span>
                <Link
                  className="cart-line-title"
                  href={"/marketplace/" + row.productId}
                >
                  {row.product.name}
                </Link>
                <span className="cart-unit-price"><Money amount={row.product.price} /> each</span>
                {!available && (
                  <span className="error">This quantity is no longer available.</span>
                )}
                <div className="cart-line-controls">
                  <div className="quantity-control" aria-label={`Quantity for ${row.product.name}`}>
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={itemBusy || row.quantity <= 1}
                      onClick={() => update(row.productId, row.quantity - 1)}
                    >
                      <Minus size={14} />
                    </button>
                    <span aria-live="polite">{itemBusy ? "…" : row.quantity}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={itemBusy || row.quantity >= maximum}
                      onClick={() => update(row.productId, row.quantity + 1)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="cart-remove"
                    disabled={itemBusy}
                    onClick={() => update(row.productId, 0)}
                  >
                    <Trash2 size={15} />
                    Remove
                  </button>
                </div>
              </div>
              <strong className="cart-line-subtotal">
                <Money amount={row.quantity * row.product.price} />
              </strong>
            </article>
          );
        })}
        {error && <p className="error" role="alert">{error}</p>}
        <Link className="text-link cart-continue-link" href="/marketplace">
          Continue shopping
        </Link>
      </div>
      <aside className="cart-summary panel">
        <h2>Order summary</h2>
        <div className="cart-summary-row">
          <span>Items ({totalQuantity})</span>
          <b><Money amount={subtotal} /></b>
        </div>
        <div className="cart-summary-row">
          <span>Shipping</span>
          <span>Arranged by seller</span>
        </div>
        <div className="cart-summary-total">
          <span>Subtotal</span>
          <b><Money amount={subtotal} /></b>
        </div>
        <p>Cash on delivery. Shipping charges, if any, are arranged directly by each seller.</p>
        {allAvailable ? (
          <Link className="button cart-checkout" href="/checkout">
            Proceed to checkout
          </Link>
        ) : (
          <button type="button" className="button cart-checkout" disabled>
            Update unavailable items
          </button>
        )}
      </aside>
    </div>
  );
}
