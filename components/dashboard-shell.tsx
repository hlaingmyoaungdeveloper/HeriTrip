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
  History,
  MessageSquareText,
  BarChart3,
  Settings,
  Warehouse,
  BadgeDollarSign,
  ShoppingCart,
  ClipboardList,
  UserRoundCheck,
} from "lucide-react";
import { BackButton } from "./back-button";
import type { LucideIcon } from "lucide-react";
const navigation: Record<"admin" | "seller", [string, string, LucideIcon][] > = {
  admin: [
    ["dashboard", "Dashboard", LayoutDashboard],
    ["accounts?view=tourists", "Users", Users],
    ["accounts?view=sellers", "Sellers", Store],
    ["applications", "Seller applications", UserRoundCheck],
    ["destinations", "Destinations", MapPinned],
    ["history", "Historical content", History],
    ["listings", "Products", Package],
    ["orders", "Orders", ShoppingBag],
    ["reviews", "Content review", MessageSquareText],
    ["analytics", "Analytics", BarChart3],
    ["settings", "Settings", Settings],
  ],
  seller: [
    ["dashboard", "Dashboard", LayoutDashboard],
    ["shop", "Store profile", Store],
    ["products", "My products", Package],
    ["inventory", "Inventory", Warehouse],
    ["orders", "Orders", ShoppingCart],
    ["sales", "Sales", BadgeDollarSign],
    ["pos", "POS", ClipboardList],
    ["analytics", "Reports", BarChart3],
    ["settings", "Store settings", Settings],
  ],
};
export function DashboardShell({
  area,
  children,
}: {
  area: keyof typeof navigation;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return (
    <div className="work-area">
      <aside>
        <div className="workspace-brand">
          <span className="workspace-mark">{area === "admin" ? "H" : "S"}</span>
          <strong>{area === "admin" ? "HeriTrip Admin" : "Seller center"}</strong>
        </div>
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
                {label}
              </Link>
            );
          })}
        </nav>
        <Logout />
      </aside>
      <div className="work-main">
        {pathname !== `/${area}` && pathname !== `/${area}/dashboard` && (
          <div className="work-main-back">
            <BackButton fallback={"/" + area + "/dashboard"} />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
