import Link from "next/link";
import { randomUUID } from "node:crypto";
import { pageUser } from "@/lib/auth";
import { readCart, cartQuote, available } from "@/lib/orders";
import { Intro, Empty } from "@/components/catalog";
import { CartView } from "@/components/cart-view";
import { Action, Field } from "@/components/forms";
import { BackButton } from "@/components/back-button";
export default async function Checkout() {
  const u = await pageUser("/checkout"),
    rows = await readCart(u.id);
  return (
    <section className="wrap page stack">
      <BackButton fallback="/cart" />
      <Intro title="Checkout">
        Pay cash on delivery. Each shop fulfills its own order.
      </Intro>
      {rows.length ? (
        <div className="split">
          <CartView rows={rows} />
          {rows.every(available) ? (
            <Action
              path="checkout"
              className="panel form"
              label="Place order"
              data={{ quote: cartQuote(rows), key: randomUUID() }}
            >
              <h2>Delivery details</h2>
              <Field name="recipient" label="Recipient" value={u.name} />
              <Field name="phone" label="Contact number" type="tel" />
              <Field name="address" label="Delivery address" type="textarea" />
              <p>Payment method · Cash on delivery</p>
            </Action>
          ) : (
            <Link className="button" href="/cart">
              Review unavailable items
            </Link>
          )}
        </div>
      ) : (
        <Empty>
          Your cart is empty.{" "}
          <Link className="text-link" href="/orders">
            View my orders
          </Link>
        </Empty>
      )}
    </section>
  );
}
