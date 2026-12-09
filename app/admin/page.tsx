import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro } from "@/components/catalog";
import Link from "next/link";
import {
  BadgeDollarSign,
  CirclePercent,
  Package,
  ShoppingBag,
  Store,
  Users,
  UserRound,
  UserRoundCheck,
  WalletCards,
} from "lucide-react";
import { AdminPagination, adminPage, adminPageCount } from "@/components/admin-ui";
import type { Query } from "@/lib/catalog";
import { Action, Field } from "@/components/forms";
import { ShopImage } from "@/components/shop-image";
import { ModeratorDashboardCharts } from "@/components/moderator-dashboard-charts";
import {
  moderatorDashboardMockData,
  type ModeratorChartDatum,
} from "@/lib/moderator-dashboard-data";
import { Text } from "@/components/language-provider";
import type { TranslationKey } from "@/lib/i18n";
import { Money } from "@/components/currency-provider";

type MonthlyOrderRow = {
  month: string;
  count: number | bigint;
};

const PLATFORM_REVENUE_RATE = 0.07;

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
  const now = new Date();
  const chartStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1),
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
    monthlyOrderRows,
    orderStatusRows,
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
    db.$queryRaw<MonthlyOrderRow[]>(Prisma.sql`
      SELECT strftime('%Y-%m', "createdAt") AS month, COUNT(*) AS count
      FROM "Order"
      WHERE "createdAt" >= ${chartStart}
      GROUP BY strftime('%Y-%m', "createdAt")
      ORDER BY month
    `),
    db.order.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
  ]);
  const chartData = {
    monthlyOrders: monthlyOrderRows.map(
      (row) => [row.month, Number(row.count)] as ModeratorChartDatum,
    ),
    orderStatuses: orderStatusRows.map(
      (row) => [row.status, row._count._all] as ModeratorChartDatum,
    ),
  };
  const hasChartData =
    chartData.monthlyOrders.length > 0 || chartData.orderStatuses.length > 0;
  const totalSellerSales = Number(revenue._sum.total ?? 0);
  const platformRevenue = totalSellerSales * PLATFORM_REVENUE_RATE;
  const netSellerPayout = totalSellerSales - platformRevenue;
  const stats = [
    { label: "Total users", labelKey: "admin.totalUsers", value: users, href: "/admin/accounts", icon: Users },
    {
      label: "Sellers",
      labelKey: "dashboard.sellers",
      value: sellers,
      href: "/admin/accounts?view=sellers",
      icon: Store,
    },
    { label: "Tourists", labelKey: "admin.tourists", value: buyers, href: "/admin/accounts", icon: UserRound },
    {
      label: "Products",
      labelKey: "dashboard.products",
      value: products,
      href: "/admin/listings",
      icon: Package,
    },
    {
      label: "Orders",
      labelKey: "dashboard.orders",
      value: orderCount,
      href: "/admin/orders",
      icon: ShoppingBag,
    },
    {
      label: "Gross seller sales",
      labelKey: "admin.grossSales",
      value: <Money amount={totalSellerSales} />,
      href: "/admin/analytics",
      icon: BadgeDollarSign,
    },
    {
      label: "Platform revenue (7%)",
      labelKey: "admin.platformRevenue",
      value: <Money amount={platformRevenue} />,
      href: "/admin/analytics",
      icon: CirclePercent,
    },
    {
      label: "Net seller payout (93%)",
      labelKey: "admin.sellerPayout",
      value: <Money amount={netSellerPayout} />,
      href: "/admin/analytics",
      icon: WalletCards,
    },
    {
      label: "Pending applications",
      labelKey: "admin.pendingApplications",
      value: pendingApplications,
      href: "/admin/applications",
      icon: UserRoundCheck,
    },
  ];

  return (
    <section className="wrap page stack">
      <div className="dashboard-header">
        <div>
          <Intro kicker={<Text id="admin.workspace" />} title={<Text id="admin.overview" />}>
            <Text id="admin.description" />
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
        {stats.map(({ label, labelKey, value, href, icon: Icon }) => (
          <Link className="panel admin-stat" key={label} href={href}>
            <span className="stat-icon">
              <Icon size={18} aria-hidden="true" />
            </span>
            <span className="admin-stat-label"><Text id={labelKey as TranslationKey} /></span>
            <strong>{value}</strong>
          </Link>
        ))}
      </div>

      <ModeratorDashboardCharts
        data={hasChartData ? chartData : moderatorDashboardMockData()}
        sample={!hasChartData}
      />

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
                        <Money amount={order.total} />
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
