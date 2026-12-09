"use client";

import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Logout } from "./forms";
import {
  LayoutDashboard,
  Users,
  Store,
  Package,
  ShoppingBag,
  MapPinned,
  BarChart3,
  Settings,
  ShoppingCart,
  ClipboardList,
  UserRoundCheck,
  Bell,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { LanguageSwitcher, useLanguage } from "./language-provider";
import type { TranslationKey } from "@/lib/i18n";
import { CurrencySwitcher } from "./currency-provider";
const navigation: Record<"admin" | "seller", [string, TranslationKey, LucideIcon][] > = {
  admin: [
    ["dashboard", "dashboard.title", LayoutDashboard],
    ["accounts?view=tourists", "dashboard.users", Users],
    ["accounts?view=sellers", "dashboard.sellers", Store],
    ["applications", "dashboard.applications", UserRoundCheck],
    ["destinations", "dashboard.destinations", MapPinned],
    ["listings", "dashboard.products", Package],
    ["orders", "dashboard.orders", ShoppingBag],
    ["analytics", "dashboard.analytics", BarChart3],
    ["settings", "dashboard.settings", Settings],
  ],
  seller: [
    ["dashboard", "dashboard.title", LayoutDashboard],
    ["shop", "dashboard.storeProfile", Store],
    ["products", "dashboard.myProducts", Package],
    ["orders", "dashboard.orders", ShoppingCart],
    ["pos", "dashboard.pos", ClipboardList],
    ["analytics", "dashboard.reports", BarChart3],
    ["settings", "dashboard.storeSettings", Settings],
  ],
};
export function DashboardShell({
  area,
  children,
  adminName,
  pendingApplications = 0,
}: {
  area: keyof typeof navigation;
  children: React.ReactNode;
  adminName?: string;
  pendingApplications?: number;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  return (
    <div
      className="work-area"
      data-area={area}
    >
      <aside>
        <div className="workspace-brand">
          <span className="workspace-mark">{area === "admin" ? "H" : "S"}</span>
          <strong>{area === "admin" ? "HeriTrip Admin" : t("dashboard.sellerCenter")}</strong>
        </div>
        <LanguageSwitcher />
        <CurrencySwitcher />
        <nav aria-label={area + " management"}>
          {navigation[area].map(([url, label, Icon]) => {
            const href = "/" + area + "/" + url.split("?")[0];
            const active =
              (pathname === href || pathname.startsWith(href + "/")) &&
              (!url.includes("?view=") ||
                searchParams.get("view") === url.split("?view=")[1]);
            return (
              <Link
                key={url}
                href={"/" + area + "/" + url}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={18} aria-hidden="true" />
                {t(label)}
              </Link>
            );
          })}
        </nav>
        <Logout />
      </aside>
      <div className="work-main">
        {area === "admin" && (
          <header className="admin-topbar">
            <Link className="admin-topbar-brand" href="/admin/dashboard">
              HeriTrip Admin
            </Link>
            <div className="admin-topbar-actions">
              <Link
                className="admin-notifications"
                href="/admin/applications"
                aria-label={`${pendingApplications} pending seller applications`}
              >
                <Bell size={19} aria-hidden="true" />
                {pendingApplications > 0 && (
                  <span>{pendingApplications}</span>
                )}
              </Link>
              <Link className="admin-profile-link" href="/admin/settings">
                <span className="admin-avatar" aria-hidden="true">
                  {adminName?.trim().charAt(0).toUpperCase() || "A"}
                </span>
                <span>{adminName || t("dashboard.administrator")}</span>
              </Link>
            </div>
          </header>
        )}
        {children}
      </div>
    </div>
  );
}
