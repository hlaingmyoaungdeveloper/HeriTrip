import { Analytics, dateFilter } from "@/components/analytics";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro } from "@/components/catalog";
import Link from "next/link";
import { PackageCheck, Store, ShoppingBag, Users, MapPinned } from "lucide-react";
import type { LucideIcon } from "lucide-react";
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ since?: string }>;
}) {
  await pageUser("/admin", "ADMIN");
  const counts = await Promise.all([
    db.user.count(),
    db.shop.count({ where: { status: "PENDING" } }),
    db.destination.count(),
    db.product.count({ where: { status: "PENDING" } }),
    db.order.count(),
  ]);
  const recent = await db.user.findMany({
    select: { id: true, name: true, role: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 8,
  });
  const approved = await db.shop.count({ where: { status: "APPROVED" } });
  return (
    <section className="wrap page stack">
      <div className="dashboard-header">
        <div>
          <Intro kicker="Administration" title="Platform overview" />
        </div>
        <div className="dashboard-header-actions">
          <span className="dashboard-date">{new Date().toLocaleDateString("en-MM", { year:"numeric", month:"short", day:"numeric" })}</span>
        </div>
      </div>
      <div className="grid cards dashboard-stats">
        {[
          ["accounts", "User accounts", Users],
          ["applications", "Pending applications", Store],
          ["destinations", "Destinations", MapPinned],
          ["listings", "Listings for review", PackageCheck],
          ["orders", "Platform orders", ShoppingBag],
        ].map((entry, i) => {
          const [path, name, Icon] = entry as [string, string, LucideIcon];
          return (
          <Link className="panel" key={path} href={"/admin/" + path}>
            <span className="stat-icon"><Icon size={20} /></span>
            <h2>{counts[i]}</h2>
            <p>{name}</p>
          </Link>
          );
        })}
      </div>
      <div className="panel">
        <h2>Approved sellers</h2>
        {approved}
      </div>
      <Analytics since={dateFilter((await searchParams).since)} />
      <section className="panel">
        <h2>Recent registrations</h2>
        {recent.map((u) => (
          <p key={u.id}>
            <Link href={"/admin/accounts/" + u.id} prefetch={false}>
              {u.name} · {u.role} · {u.createdAt.toISOString().slice(0, 10)}
            </Link>
          </p>
        ))}
      </section>
    </section>
  );
}
