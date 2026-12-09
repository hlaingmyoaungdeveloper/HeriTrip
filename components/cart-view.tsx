import { type CartRows, available } from "@/lib/orders";
import { Money } from "@/components/currency-provider";
import Link from "next/link";
import { Action, Field } from "@/components/forms";
export function CartView({
  rows,
  edit = false,
}: {
  rows: CartRows;
  edit?: boolean;
}) {
  const groups = new Map<string, CartRows>();
  for (const row of rows) {
    const group = groups.get(row.product.shopId) ?? [];
    group.push(row);
    groups.set(row.product.shopId, group);
  }
  return (
    <div className="stack">
      {Array.from(groups, ([id, items]) => (
        <section key={id} className="panel">
          <h2>{items[0].product.shop.name}</h2>
          {items.map((r) => (
            <div key={r.productId} className="line stack">
              <div className="row spread">
                <Link
                  className="text-link"
                  href={"/marketplace/" + r.productId}
                >
                  {r.product.name}
                </Link>
                <b><Money amount={r.quantity * r.product.price} /></b>
              </div>
              <p>
                <Money amount={r.product.price} /> × {r.quantity}
                {!available(r) && " · Unavailable in this quantity"}
              </p>
              {edit && (
                <div className="row">
                  <Action
                    path="cart"
                    data={{ productId: r.productId }}
                    label="Update"
                    className="inline form"
                    quiet
                  >
                    <Field
                      type="number"
                      name="quantity"
                      label="Quantity"
                      value={r.quantity}
                      min={1}
                      max={50}
                    />
                  </Action>
                  <Action
                    path="cart"
                    data={{ productId: r.productId, quantity: 0 }}
                    label="Remove"
                    quiet
                    className="inline"
                  />
                </div>
              )}
            </div>
          ))}
          <div className="row spread line">
            <span>Shop subtotal</span>
            <b>
              <Money amount={items.reduce((n, r) => n + r.quantity * r.product.price, 0)} />
            </b>
          </div>
        </section>
      ))}
      <p className="total row spread">
        <b>Order total</b>
        <b><Money amount={rows.reduce((n, r) => n + r.quantity * r.product.price, 0)} /></b>
      </p>
    </div>
  );
}
