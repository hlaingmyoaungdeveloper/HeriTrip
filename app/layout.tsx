import type { Metadata } from "next";
import Link from "next/link";
import { Navigation } from "@/components/navigation";
import { Brand } from "@/components/brand";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ToastHost } from "@/components/toast-host";
import { CartSelectionProvider } from "@/components/cart-selection";
import { readCart } from "@/lib/orders";
import "./globals.css";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: {
    default: "HeriTrip — Myanmar heritage & handicrafts",
    template: "%s · HeriTrip",
  },
  description: "Discover Myanmar’s heritage destinations and handmade crafts.",
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await currentUser();
  const cartCount = user
    ? (
        await db.cartItem.aggregate({
          where: { userId: user.id },
          _sum: { quantity: true },
        })
      )._sum.quantity ?? 0
    : 0;
  const initialCartItems = user
    ? (await readCart(user.id)).map((row) => ({
        id: row.product.id,
        name: row.product.name,
        price: row.product.price,
        image: row.product.image,
        stock: row.product.stock,
        shop: { name: row.product.shop.name },
        quantity: row.quantity,
      }))
    : [];
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <CartSelectionProvider initialItems={initialCartItems}>
          <Navigation
            name={user?.name}
            role={user?.role}
            initialCartCount={cartCount}
          />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <ToastHost />
          {user?.role !== "SELLER" && user?.role !== "ADMIN" && (
          <footer>
            <div className="wrap row spread">
              <Brand />
              <nav aria-label="Footer">
                <Link href="/become-a-seller">Become a seller</Link>
                <Link href="/orders">My orders</Link>
                <Link href="/profile">Profile</Link>
              </nav>
            </div>
          </footer>
          )}
        </CartSelectionProvider>
      </body>
    </html>
  );
}
