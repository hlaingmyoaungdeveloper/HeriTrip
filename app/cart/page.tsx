import { pageUser } from "@/lib/auth";
import { readCart } from "@/lib/orders";
import { Intro } from "@/components/catalog";
import { CartWorkspace } from "@/components/cart-workspace";
import { BackButton } from "@/components/back-button";
export default async function Cart() {
  const u = await pageUser("/cart"),
    rows = await readCart(u.id);
  return (
    <section className="wrap page stack">
      <BackButton fallback="/marketplace" />
      <Intro kicker="Your selection" title="Shopping cart">
        Review your items, adjust quantities and continue to secure checkout.
      </Intro>
      <CartWorkspace initialRows={rows} />
    </section>
  );
}
