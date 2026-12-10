import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Navigation } from "@/components/navigation";
import { ToastHost } from "@/components/toast-host";
import { CartSelectionProvider } from "@/components/cart-selection";
import { SiteFooter } from "@/components/site-footer";
import { LanguageProvider } from "@/components/language-provider";
import type { Language } from "@/lib/i18n";
import { CurrencyProvider, type Currency } from "@/components/currency-provider";
import { DemoAuthProvider } from "@/components/demo-auth-provider";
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
  const cookieStore = await cookies();
  const languageCookie = cookieStore.get("heritrip-language")?.value;
  const initialLanguage: Language = languageCookie === "my" ? "my" : "en";
  const currencyCookie = cookieStore.get("heritrip-currency")?.value;
  const initialCurrency: Currency = currencyCookie === "USD" ? "USD" : "MMK";
  return (
    <html lang={initialLanguage === "my" ? "my" : "en"}>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <LanguageProvider initialLanguage={initialLanguage}>
        <CurrencyProvider initialCurrency={initialCurrency}>
        <DemoAuthProvider>
        <CartSelectionProvider initialItems={[]}>
          <Navigation initialCartCount={0} />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <ToastHost />
          <SiteFooter />
        </CartSelectionProvider>
        </DemoAuthProvider>
        </CurrencyProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
