"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, Package, ShoppingBag, Store, Users } from "lucide-react";
import { useDemoAuth } from "./demo-auth-provider";
import type { DemoRole } from "@/lib/indexed-db";

export function DemoRoleGuard({ role, children }: { role: DemoRole; children: React.ReactNode }) {
  const { user, ready } = useDemoAuth();
  const router = useRouter();
  useEffect(() => {
    if (ready && user?.role !== role) router.replace("/sign-in");
  }, [ready, role, router, user]);
  if (!ready) return <section className="wrap page"><p>Loading demo account…</p></section>;
  if (user?.role !== role) return null;
  return children;
}

export function DemoAdminDashboard() {
  return <section className="wrap page stack"><div className="section-head"><div><span className="eyebrow">IndexedDB demo</span><h1>Admin dashboard</h1></div></div><div className="stats-grid"><article className="panel stat"><Users /><strong>3</strong><span>Demo accounts</span></article><article className="panel stat"><Store /><strong>2</strong><span>Demo sellers</span></article><article className="panel stat"><Package /><strong>0</strong><span>Local products</span></article><article className="panel stat"><ShoppingBag /><strong>0</strong><span>Local orders</span></article></div><section className="panel"><h2>Browser-only demo mode</h2><p>Users and application data are stored in this browser&apos;s IndexedDB. Clearing site data resets the demo.</p></section></section>;
}

export function DemoSellerDashboard({ section = "dashboard" }: { section?: string }) {
  return <section className="wrap page stack"><div className="section-head"><div><span className="eyebrow">IndexedDB demo</span><h1>Seller {section}</h1></div></div><div className="stats-grid"><article className="panel stat"><Package /><strong>0</strong><span>Products</span></article><article className="panel stat"><ShoppingBag /><strong>0</strong><span>Orders</span></article><article className="panel stat"><BarChart3 /><strong>MMK 0</strong><span>Sales</span></article></div><section className="panel"><h2>Seller workspace</h2><p>This demo account and its future records are stored locally in IndexedDB.</p></section></section>;
}
