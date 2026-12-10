import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Navigation } from "@/components/navigation";
import { currentUser } from "@/lib/auth";
import { ToastHost } from "@/components/toast-host";
import { CartSelectionProvider } from "@/components/cart-selection";
import { SiteFooter } from "@/components/site-footer";
import { LanguageProvider } from "@/components/language-provider";
import type { Language } from "@/lib/i18n";
import { CurrencyProvider, type Currency } from "@/components/currency-provider";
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
  const cookieStore = await cookies();
  const languageCookie = cookieStore.get("heritrip-language")?.value;
  const initialLanguage: Language = languageCookie === "my" ? "my" : "en";
  const currencyCookie = cookieStore.get("heritrip-currency")?.value;
  const initialCurrency: Currency = currencyCookie === "USD" ? "USD" : "MMK";
  const cartRows = user ? await readCart(user.id) : [];
  const cartCount = cartRows.reduce((sum, row) => sum + row.quantity, 0);
  const initialCartItems = cartRows.map((row) => ({
    id: row.product.id,
    name: row.product.name,
    price: row.product.price,
    image: row.product.image,
    stock: row.product.stock,
    shop: { name: row.product.shop.name },
    quantity: row.quantity,
  }));
  return (
    <html lang={initialLanguage === "my" ? "my" : "en"}>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <LanguageProvider initialLanguage={initialLanguage}>
        <CurrencyProvider initialCurrency={initialCurrency}>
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
          <SiteFooter />
        </CartSelectionProvider>
        </CurrencyProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
