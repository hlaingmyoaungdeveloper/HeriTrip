"use client";

import { useMemo, useRef, useState } from "react";
import { Minus, Plus, Printer, Search, ShoppingCart, Trash2 } from "lucide-react";
import { Money } from "./currency-provider";
import { optimizedImageSource } from "@/lib/images";
import { post } from "./forms";

type PosProduct = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  image: string | null;
};

type PosItem = PosProduct & { quantity: number };

export function PosWorkspace({
  products,
  shopName,
}: {
  products: PosProduct[];
  shopName: string;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [items, setItems] = useState<PosItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<null | {
    id: string;
    createdAt: string;
    total: number;
    items: Array<{ name: string; quantity: number; price: number }>;
  }>(null);
  const submissionLock = useRef(false);

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))].sort(),
    [products],
  );
  const visibleProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          (!category || product.category === category) &&
          (!query ||
            product.name.toLowerCase().includes(query.toLowerCase()) ||
            product.category.toLowerCase().includes(query.toLowerCase())),
      ),
    [category, products, query],
  );
  const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  function add(product: PosProduct) {
    setError("");
    setReceipt(null);
    setItems((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (!existing) return [...current, { ...product, quantity: 1 }];
      return current.map((item) =>
        item.id === product.id
          ? { ...item, quantity: Math.min(product.stock, item.quantity + 1) }
          : item,
      );
    });
  }

  function changeQuantity(id: string, quantity: number) {
    setItems((current) =>
      current
        .map((item) =>
          item.id === id
            ? {
                ...item,
                quantity: Math.max(0, Math.min(item.stock, quantity)),
              }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  async function completeSale() {
    if (submissionLock.current || !items.length) return;
    submissionLock.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await post("seller/pos", {
        key: crypto.randomUUID(),
        paymentMethod: "CASH",
        items: items.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
      });
      setReceipt({
        id: result.id,
        createdAt: result.createdAt,
        total: result.total,
        items: items.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price,
        })),
      });
      setItems([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The sale could not be completed.");
    } finally {
      submissionLock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="pos-layout">
      <section className="pos-products">
        <div className="pos-toolbar">
          <label className="pos-search">
            <Search size={18} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search inventory"
              aria-label="Search POS products"
            />
          </label>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="POS category"
          >
            <option value="">All categories</option>
            {categories.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </div>
        <div className="pos-product-grid">
          {visibleProducts.map((product) => (
            <button
              type="button"
              className="pos-product-card"
              key={product.id}
              disabled={product.stock < 1}
              onClick={() => add(product)}
            >
              {product.image ? (
                <img src={optimizedImageSource(product.image)} alt="" />
              ) : (
                <span className="pos-product-placeholder"><ShoppingCart size={24} /></span>
              )}
              <span className="pos-product-info">
                <b>{product.name}</b>
                <span><Money amount={product.price} /></span>
                <small>{product.stock ? `${product.stock} in stock` : "Out of stock"}</small>
              </span>
            </button>
          ))}
        </div>
        {!visibleProducts.length && (
          <div className="empty-state">No products match this search.</div>
        )}
      </section>

      <aside className="pos-sale">
        <header className="pos-sale-header">
          <div>
            <span className="eyebrow">Current sale</span>
            <h2>{quantity} item{quantity === 1 ? "" : "s"}</h2>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              className="text-button"
              onClick={() => setItems([])}
              disabled={busy}
            >
              Clear
            </button>
          )}
        </header>
        <div className="pos-sale-items">
          {items.map((item) => (
            <article className="pos-sale-item" key={item.id}>
              <div>
                <b>{item.name}</b>
                <span><Money amount={item.price} /> each</span>
              </div>
              <div className="quantity-control">
                <button
                  type="button"
                  aria-label={`Decrease ${item.name}`}
                  onClick={() => changeQuantity(item.id, item.quantity - 1)}
                  disabled={busy}
                >
                  <Minus size={14} />
                </button>
                <span>{item.quantity}</span>
                <button
                  type="button"
                  aria-label={`Increase ${item.name}`}
                  onClick={() => changeQuantity(item.id, item.quantity + 1)}
                  disabled={busy || item.quantity >= item.stock}
                >
                  <Plus size={14} />
                </button>
              </div>
              <b><Money amount={item.price * item.quantity} /></b>
              <button
                type="button"
                className="icon-button"
                aria-label={`Remove ${item.name}`}
                onClick={() => changeQuantity(item.id, 0)}
                disabled={busy}
              >
                <Trash2 size={16} />
              </button>
            </article>
          ))}
          {!items.length && (
            <div className="empty-state">Select products to start a sale.</div>
          )}
        </div>
        {error && <p className="error pos-error" role="alert">{error}</p>}
        <footer className="pos-footer">
          <div className="cart-summary-row">
            <span>Payment</span>
            <b>Cash</b>
          </div>
          <div className="cart-summary-total">
            <span>Total</span>
            <b><Money amount={total} /></b>
          </div>
          <button
            type="button"
            className="button pos-confirm"
            disabled={busy || !items.length}
            onClick={completeSale}
            aria-busy={busy}
          >
            {busy ? "Processing…" : "Complete sale"}
          </button>
        </footer>
      </aside>

      {receipt && (
        <section className="pos-receipt" role="dialog" aria-modal="true" aria-label="Sale receipt">
          <header>
            <span className="eyebrow">Payment complete</span>
            <h2>{shopName}</h2>
            <p>Transaction {receipt.id.slice(-8).toUpperCase()}</p>
          </header>
          <div className="receipt-lines">
            {receipt.items.map((item) => (
              <div key={item.name}>
                <span>{item.name} × {item.quantity}</span>
                <b><Money amount={item.price * item.quantity} /></b>
              </div>
            ))}
          </div>
          <div className="cart-summary-total">
            <span>Total</span>
            <b><Money amount={receipt.total} /></b>
          </div>
          <p>Cash · {new Date(receipt.createdAt).toLocaleString()}</p>
          <div className="modal-actions">
            <button type="button" className="button modal-cancel" onClick={() => setReceipt(null)}>
              Close
            </button>
            <button type="button" className="button" onClick={() => window.print()}>
              <Printer size={16} /> Print receipt
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
