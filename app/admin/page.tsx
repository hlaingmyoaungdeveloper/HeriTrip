import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro } from "@/components/catalog";
import Link from "next/link";
import {
  BadgeDollarSign,
  Package,
  ShoppingBag,
  Store,
  Users,
  UserRound,
  UserRoundCheck,
} from "lucide-react";
import { mmk } from "@/lib/catalog";
import { AdminPagination, adminPage, adminPageCount } from "@/components/admin-ui";
import type { Query } from "@/lib/catalog";
import { Action, Field } from "@/components/forms";
import { ShopImage } from "@/components/shop-image";

function activityDate(date: Date) {
  return date.toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default async function Admin({ searchParams }: { searchParams: Promise<Query> }) {
  await pageUser("/admin", "ADMIN");
  const query = await searchParams;
  const pageSize = 5;
  const [recentUserCount, recentOrderCount] = await Promise.all([
    db.user.count(),
    db.order.count(),
  ]);
  const categories = await db.category.findMany({ orderBy: { name: "asc" } });
  const ordersPages = adminPageCount(recentOrderCount, pageSize);
  const registrationPages = adminPageCount(recentUserCount, pageSize);
  const ordersPage = Math.min(adminPage(query, "ordersPage"), ordersPages);
  const registrationsPage = Math.min(
    adminPage(query, "registrationsPage"),
    registrationPages,
  );
  const [
    users,
    sellers,
    buyers,
    products,
    orderCount,
    revenue,
    pendingApplications,
    recentUsers,
    recentOrders,
  ] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { role: "SELLER" } }),
    db.user.count({ where: { role: "TOURIST" } }),
    db.product.count(),
    db.order.count(),
    db.order.aggregate({
      where: { status: "DELIVERED" },
      _sum: { total: true },
    }),
    db.shop.count({ where: { status: "PENDING" } }),
    db.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      skip: (registrationsPage - 1) * pageSize,
      take: pageSize,
    }),
    db.order.findMany({
      select: {
        id: true,
        status: true,
        total: true,
        createdAt: true,
        user: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (ordersPage - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  const stats = [
    { label: "Total users", value: users, href: "/admin/accounts", icon: Users },
    {
      label: "Sellers",
      value: sellers,
      href: "/admin/accounts?view=sellers",
      icon: Store,
    },
    { label: "Tourists", value: buyers, href: "/admin/accounts", icon: UserRound },
    {
      label: "Products",
      value: products,
      href: "/admin/listings",
      icon: Package,
    },
    {
      label: "Orders",
      value: orderCount,
      href: "/admin/orders",
      icon: ShoppingBag,
    },
    {
      label: "Delivered revenue",
      value: mmk(Number(revenue._sum.total ?? 0)),
      href: "/admin/analytics",
      icon: BadgeDollarSign,
    },
    {
      label: "Pending applications",
      value: pendingApplications,
      href: "/admin/applications",
      icon: UserRoundCheck,
    },
  ];

  return (
    <section className="wrap page stack">
      <div className="dashboard-header">
        <div>
          <Intro kicker="Administration" title="Platform overview">
            Monitor HeriTrip activity and review platform operations.
          </Intro>
        </div>
        <div className="dashboard-header-actions">
          <span className="dashboard-date">
            {new Date().toLocaleDateString("en-MM", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </span>
        </div>
      </div>

      <section className="panel admin-category-section">
        <div className="section-head">
          <div>
            <span className="eyebrow">Catalog</span>
            <h2>Categories</h2>
          </div>
          <details className="destination-create">
            <summary className="button">+ Add New Category</summary>
            <div className="destination-create-panel panel">
              <h2>Create category</h2>
              <Action
                path="admin/category"
                label="Save category"
                success="Category created."
                toastSuccess
              >
                <Field name="name" label="Category name" />
                <Field name="description" label="Description" type="textarea" required={false} />
                <ShopImage label="Category image or icon" name="image" initial={null} />
              </Action>
            </div>
          </details>
        </div>
        {categories.length ? (
          <div className="admin-category-list">
            {categories.map((category) => (
              <article className="admin-category-item" key={category.id}>
                {category.image && <img src={category.image} alt="" />}
                <div>
                  <strong>{category.name}</strong>
                  <p>{category.description || "No description"}</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="muted">No categories have been added.</p>
        )}
      </section>

      <div className="grid cards dashboard-stats">
        {stats.map(({ label, value, href, icon: Icon }) => (
          <Link className="panel admin-stat" key={label} href={href}>
            <span className="stat-icon">
              <Icon size={18} aria-hidden="true" />
            </span>
            <span className="admin-stat-label">{label}</span>
            <strong>{value}</strong>
          </Link>
        ))}
      </div>

      <section
        className="admin-activity-section"
        aria-labelledby="admin-activity-title"
      >
        <h2 className="admin-activity-title" id="admin-activity-title">
          Recent activity
        </h2>
        <div className="admin-activity-grid">
          <section className="panel admin-recent admin-activity-panel">
            <div className="section-head">
              <h3>Recent Orders</h3>
              <Link className="text-link" href="/admin/orders">
                View all
              </Link>
            </div>
            {recentOrders.length ? (
              <ul className="admin-activity-list">
                {recentOrders.map((order) => (
                  <li className="admin-order-row" key={order.id}>
                    <div className="admin-order-heading">
                      <Link
                        className="admin-activity-link"
                        href={"/admin/orders/" + order.id}
                      >
                        Order {order.id.slice(-8).toUpperCase()}
                      </Link>
                      <strong className="admin-activity-total">
                        {mmk(order.total)}
                      </strong>
                    </div>
                    <div className="admin-order-meta">
                      <Link href={"/admin/accounts/" + order.user.id}>
                        {order.user.name}
                      </Link>
                      <time dateTime={order.createdAt.toISOString()}>
                        {activityDate(order.createdAt)}
                      </time>
                      <span
                        className="admin-status-badge"
                        data-status={order.status.toLowerCase()}
                      >
                        {order.status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="admin-activity-empty">No orders yet.</p>
            )}
            <AdminPagination
              path="/admin"
              query={query}
              page={ordersPage}
              pageSize={pageSize}
              total={recentOrderCount}
              pageParam="ordersPage"
            />
          </section>

          <section className="panel admin-recent admin-activity-panel">
            <div className="section-head">
              <h3>Recent Registrations</h3>
              <Link className="text-link" href="/admin/accounts">
                View all
              </Link>
            </div>
            {recentUsers.length ? (
              <ul className="admin-activity-list">
                {recentUsers.map((user) => (
                  <li className="admin-user-row" key={user.id}>
                    <div className="admin-user-heading">
                      <div className="admin-user-identity">
                        <Link
                          className="admin-activity-link"
                          href={"/admin/accounts/" + user.id}
                        >
                          {user.name}
                        </Link>
                        <span>{user.email}</span>
                      </div>
                      <time dateTime={user.createdAt.toISOString()}>
                        {activityDate(user.createdAt)}
                      </time>
                    </div>
                    <div className="admin-user-badges">
                      <span
                        className="admin-role-badge"
                        data-role={user.role.toLowerCase()}
                      >
                        {user.role === "TOURIST"
                          ? "Tourist"
                          : user.role === "SELLER"
                            ? "Seller"
                            : "Admin"}
                      </span>
                      <span
                        className={`status-pill ${user.active ? "is-active" : "is-inactive"}`}
                      >
                        {user.active ? "Active" : "Suspended"}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="admin-activity-empty">No registrations yet.</p>
            )}
            <AdminPagination
              path="/admin"
              query={query}
              page={registrationsPage}
              pageSize={pageSize}
              total={recentUserCount}
              pageParam="registrationsPage"
            />
          </section>
        </div>
      </section>
    </section>
  );
}
