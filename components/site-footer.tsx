"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "./brand";
import { useLanguage } from "./language-provider";

const DASHBOARD_ROUTES = ["/admin", "/seller"];

export function SiteFooter() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const isDashboardRoute = DASHBOARD_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (isDashboardRoute) return null;

  return (
    <footer className="site-footer">
      <div className="wrap row spread">
        <Brand />
        <nav aria-label="Footer">
          <Link href="/become-a-seller">{t("footer.becomeSeller")}</Link>
          <Link href="/orders">{t("footer.orders")}</Link>
          <Link href="/profile">{t("footer.profile")}</Link>
        </nav>
      </div>
    </footer>
  );
}
