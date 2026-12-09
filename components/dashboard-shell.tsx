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
const navigation: Record<"admin" | "seller", [string, string, LucideIcon][] > = {
  admin: [
    ["dashboard", "Dashboard", LayoutDashboard],
    ["accounts?view=tourists", "Users", Users],
    ["accounts?view=sellers", "Sellers", Store],
    ["applications", "Seller applications", UserRoundCheck],
    ["destinations", "Destinations", MapPinned],
    ["listings", "Products", Package],
    ["orders", "Orders", ShoppingBag],
    ["analytics", "Analytics", BarChart3],
    ["settings", "Settings", Settings],
  ],
  seller: [
    ["dashboard", "Dashboard", LayoutDashboard],
    ["shop", "Store profile", Store],
    ["products", "My products", Package],
    ["orders", "Orders", ShoppingCart],
    ["pos", "POS", ClipboardList],
    ["analytics", "Reports", BarChart3],
    ["settings", "Store settings", Settings],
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
  return (
    <div
      className="work-area"
      data-area={area === "admin" ? "admin" : undefined}
    >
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
                <span>{adminName || "Administrator"}</span>
              </Link>
            </div>
          </header>
        )}
        {children}
      </div>
    </div>
  );
}
