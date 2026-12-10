import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { sellerDashboardMockData } from "@/lib/seller-dashboard-data";
import type { ReactNode } from "react";
import { CurrencyCode, Money, MoneyCompact, MoneyTitle } from "./currency-provider";

function add(group: Map<string, number>, key: string, value = 1) {
  group.set(key, (group.get(key) || 0) + value);
}
export function Chart({
  title,
  values,
  money = false,
  kind = "bar",
}: {
  title: string;
  values: Map<string, number>;
  money?: boolean;
  kind?: "bar" | "line" | "donut";
}) {
  const rawEntries = Array.from(values);
  const isTimeline = rawEntries.every(([label]) => /^\d{4}-\d{2}/.test(label));
  const entries = isTimeline
    ? [...rawEntries].sort(([a], [b]) => a.localeCompare(b))
    : rawEntries;
  const max = Math.max(1, ...values.values());
  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  const points = entries.map(([, value], index) => {
    const x = entries.length < 2 ? 300 : 24 + (index * 552) / (entries.length - 1);
    const y = 176 - (value / max) * 148;
    return [x, y] as const;
  });
  const line = points.map(([x, y]) => `${x},${y}`).join(" ");
  let donutOffset = 0;
  const donutSegments = entries.map(([name, value], index) => {
    const length = total ? (value / total) * 276.46 : 0;
    const offset = donutOffset;
    donutOffset += length;
    return { name, value, index, length, offset };
  });
  return (
    <section className="panel chart-card">
      <h3>{title}</h3>
      {!entries.length ? (
        <p className="chart-empty">No records yet for this period.</p>
      ) : kind === "line" ? (
        <>
          <div className="chart-plot">
            <svg viewBox="0 0 600 200" role="img" aria-label={title}>
              <title>{title}</title>
              {[28, 77, 126, 176].map((y) => (
                <line
                  key={y}
                  x1="20"
                  x2="580"
                  y1={y}
                  y2={y}
                  className="chart-grid-line"
                />
              ))}
              <polygon
                points={`20,176 ${line} 580,176`}
                className="chart-area"
              />
              <polyline points={line} className="chart-line" />
              {points.map(([x, y], index) => (
                <circle
                  key={entries[index][0]}
                  cx={x}
                  cy={y}
                  r="4"
                  className="chart-point"
                >
                  <title>
                    {entries[index][0]}:{" "}
                    {money ? <Money amount={entries[index][1]} /> : entries[index][1]}
                  </title>
                </circle>
              ))}
            </svg>
          </div>
          <div className="chart-axis-labels">
            <span>{entries[0][0]}</span>
            <span>{entries[entries.length - 1][0]}</span>
          </div>
          <p className="chart-caption">
            {entries.length} reporting periods · latest{" "}
            {money ? <Money amount={entries[entries.length - 1][1]} /> : entries[entries.length - 1][1]}
          </p>
        </>
      ) : kind === "donut" ? (
        <div className="donut-layout">
          <svg
            viewBox="0 0 120 120"
            role="img"
            aria-label={`${title}: ${total.toLocaleString()} orders`}
          >
            <title>{title}</title>
            <circle cx="60" cy="60" r="44" className="donut-track" />
            {donutSegments.map(({ name, value, index, length, offset }) => (
              <circle
                key={name}
                cx="60"
                cy="60"
                r="44"
                className={`donut-segment donut-segment-${index % 4}`}
                strokeDasharray={`${length} ${276.46 - length}`}
                strokeDashoffset={-offset}
              >
                <title>
                  {name}: {value.toLocaleString()} (
                  {total ? Math.round((value / total) * 100) : 0}%)
                </title>
              </circle>
            ))}
            <text x="60" y="58" className="donut-total">
              {total.toLocaleString()}
            </text>
            <text x="60" y="73" className="donut-label">
              orders
            </text>
          </svg>
          <ul className="chart-legend">
            {entries.map(([name, value], index) => (
              <li key={name}>
                <span className={`legend-dot legend-dot-${index % 4}`} />
                <span>{name.replaceAll("_", " ").toLowerCase()}</span>
                <b>{value.toLocaleString()}</b>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="chart-bars" role="list" aria-label={title}>
          {entries.map(([name, value]) => (
            <div className="chart-bar-row" key={name} role="listitem">
              <div className="chart-bar-label">
                <span title={name}>{name}</span>
                <b>{money ? <Money amount={value} /> : value.toLocaleString()}</b>
              </div>
              <div
                className="chart-bar-track"
                role="meter"
                aria-label={name}
                aria-valuemin={0}
                aria-valuemax={max}
                aria-valuenow={value}
              >
                <span style={{ width: `${(value / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function SellerMonthlyChart({
  title,
  values,
  money = false,
  unit,
}: {
  title: string;
  values: Map<string, number>;
  money?: boolean;
  unit: string;
}) {
  const entries = [...values]
    .filter(([month]) => typeof month === "string")
    .sort(([a], [b]) => a.localeCompare(b));
  const max = Math.max(1, ...entries.map(([, value]) => value));
  const step = Math.ceil(max / 4);
  const chart = { left: 64, top: 16, width: 628, height: 194 };
  const slot = entries.length ? chart.width / entries.length : chart.width;
  const barWidth = Math.min(36, slot * 0.62);
  const yLabel = (value: number) => value.toLocaleString("en-MM");
  return (
    <section className="panel chart-card seller-monthly-chart">
      <h3>{title}</h3>
      {entries.length ? (
        <>
          <div className="chart-plot">
            <svg viewBox="0 0 720 254" role="img" aria-label={`${title}, by month`}>
              <title>{title}</title>
              <desc>{unit} per month. Hover over each bar for the exact value.</desc>
              {[0, 1, 2, 3, 4].map((tick) => {
                const value = step * (4 - tick);
                const y = chart.top + (chart.height * tick) / 4;
                return (
                  <g key={tick}>
                    <line x1={chart.left} x2={chart.left + chart.width} y1={y} y2={y} className="chart-grid-line" />
                    <text x={chart.left - 8} y={y + 4} textAnchor="end" className="seller-chart-axis-value">
                      {money ? <MoneyCompact amount={value} /> : yLabel(value)}
                    </text>
                  </g>
                );
              })}
              {entries.map(([month, value], index) => {
                const height = (value / (step * 4)) * chart.height;
                const x = chart.left + slot * index + (slot - barWidth) / 2;
                const y = chart.top + chart.height - height;
                const label = new Intl.DateTimeFormat("en", {
                  month: "short",
                  timeZone: "UTC",
                }).format(new Date(`${month}-01T00:00:00Z`));
                return (
                  <g key={month}>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={Math.max(height, 1)}
                      rx="4"
                      className="seller-chart-bar"
                    >
                      {money ? (
                        <MoneyTitle amount={value} prefix={`${month}: `} />
                      ) : (
                        <title>{`${month}: ${value.toLocaleString()} ${unit}`}</title>
                      )}
                    </rect>
                    <text
                      x={x + barWidth / 2}
                      y={chart.top + chart.height + 18}
                      textAnchor="middle"
                      className="seller-chart-axis-value"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
              <text
                x="15"
                y={chart.top + chart.height / 2}
                textAnchor="middle"
                transform={`rotate(-90 15 ${chart.top + chart.height / 2})`}
                className="seller-chart-axis-title"
              >
                {money ? <>Sales amount (<CurrencyCode />)</> : "Orders"}
              </text>
              <text x={chart.left + chart.width / 2} y="250" textAnchor="middle" className="seller-chart-axis-title">
                Months
              </text>
            </svg>
          </div>
          <p className="chart-caption">{unit} by calendar month · hover over a bar for the total</p>
        </>
      ) : (
        <p className="chart-empty">No records yet for this period.</p>
      )}
    </section>
  );
}

export function dateFilter(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(value + "T00:00:00Z");
  return Number.isNaN(date.getTime()) ? undefined : date;
}
export async function Analytics({
  shopId,
  since,
}: {
  shopId?: string;
  since?: Date;
}) {
  if (shopId) {
    type SellerMonth = { month: string; sales: number | bigint; orders: number | bigint };
    type SellerProduct = { name: string; quantity: number | bigint };
    const now = new Date();
    const defaultStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1),
    );
    const start = since ?? defaultStart;
    const firstMonth = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1),
    );
    const currentMonth = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );
    const monthKeys: string[] = [];
    for (const cursor = new Date(firstMonth); cursor <= currentMonth; cursor.setUTCMonth(cursor.getUTCMonth() + 1)) {
      monthKeys.push(cursor.toISOString().slice(0, 7));
    }
    const [monthly, topProducts] = await Promise.all([
      db.$queryRaw<SellerMonth[]>(Prisma.sql`
        SELECT TO_CHAR("createdAt", 'YYYY-MM') AS month,
          COALESCE(SUM(CASE WHEN "status" = 'DELIVERED' THEN "total" ELSE 0 END), 0) AS sales,
          COUNT(*) AS orders
        FROM "Order" WHERE "shopId" = ${shopId}
        AND "createdAt" >= ${start}
        GROUP BY TO_CHAR("createdAt", 'YYYY-MM') ORDER BY month
      `),
      db.$queryRaw<SellerProduct[]>(Prisma.sql`
        SELECT i."name", SUM(i."quantity") AS quantity
        FROM "OrderItem" i JOIN "Order" o ON o."id" = i."orderId"
        WHERE o."shopId" = ${shopId} AND o."status" = 'DELIVERED'
        AND o."createdAt" >= ${start}
        GROUP BY i."name" ORDER BY quantity DESC LIMIT 10
      `),
    ]);
    let sales = new Map(monthKeys.map((month) => [month, 0]));
    let orderVolume = new Map(monthKeys.map((month) => [month, 0]));
    let products = new Map<string, number>();
    for (const row of monthly) {
      sales.set(row.month, Number(row.sales));
      orderVolume.set(row.month, Number(row.orders));
    }
    for (const row of topProducts) products.set(row.name, Number(row.quantity));
    const hasChartData =
      monthly.some((row) => Number(row.sales) > 0 || Number(row.orders) > 0) ||
      topProducts.length > 0;
    if (!hasChartData) {
      const sample = sellerDashboardMockData(now);
      sales = new Map(sample.sales);
      orderVolume = new Map(sample.orderVolume);
      products = new Map(sample.products);
    }
    return (
      <section className="seller-analytics">
        <div className="section-head seller-analytics-heading">
          <div>
            <span className="eyebrow">Store analytics</span>
            <h2>Sales performance</h2>
          </div>
          {!hasChartData && (
            <span className="seller-sample-badge">Sample data</span>
          )}
        </div>
        <div className="seller-chart-grid">
          <SellerMonthlyChart title="Monthly sales" values={sales} money unit="Delivered sales" />
          <SellerMonthlyChart title="Monthly order volume" values={orderVolume} unit="Orders" />
          <Chart title="Top selling products" values={products} kind="bar" />
        </div>
      </section>
    );
  }
  const orderFilters = Prisma.sql`
    ${shopId ? Prisma.sql`AND o."shopId" = ${shopId}` : Prisma.empty}
    ${since ? Prisma.sql`AND o."createdAt" >= ${since}` : Prisma.empty}
  `;
  const productFilter = shopId
    ? Prisma.sql`WHERE "shopId" = ${shopId}`
    : Prisma.empty;
  type Rollup = {
    kind: string;
    label: string;
    count: number | bigint;
    amount: number | bigint | null;
  };
  type Registration = {
    role: string;
    month: string;
    count: number | bigint;
  };
  type ProductStats = { products: number | bigint; lowStock: number | bigint };
  const [rollups, soldRows, productStats, registrations, favoritePlaces, orders] =
    await Promise.all([
      db.$queryRaw<Rollup[]>(Prisma.sql`
        SELECT 'summary' AS kind, 'all' AS label, COUNT(*) AS count,
          SUM(CASE WHEN o."status" = 'DELIVERED' THEN o."total" ELSE 0 END) AS amount
        FROM "Order" o WHERE 1 = 1 ${orderFilters}
        UNION ALL
        SELECT 'status', o."status"::text, COUNT(*),
          SUM(CASE WHEN o."status" = 'DELIVERED' THEN o."total" ELSE 0 END)
        FROM "Order" o WHERE 1 = 1 ${orderFilters} GROUP BY o."status"
        UNION ALL
        SELECT 'trend', TO_CHAR(o."createdAt", 'YYYY-MM'), COUNT(*),
          SUM(CASE WHEN o."status" = 'DELIVERED' THEN o."total" ELSE 0 END)
        FROM "Order" o WHERE 1 = 1 ${orderFilters} GROUP BY TO_CHAR(o."createdAt", 'YYYY-MM')
        UNION ALL
        SELECT 'monthly', TO_CHAR(o."createdAt", 'YYYY-MM'), COUNT(*), SUM(o."total")
        FROM "Order" o WHERE o."status" = 'DELIVERED' ${orderFilters}
        GROUP BY TO_CHAR(o."createdAt", 'YYYY-MM')
        UNION ALL
        SELECT 'daily', TO_CHAR(o."createdAt", 'YYYY-MM-DD'), COUNT(*), SUM(o."total")
        FROM "Order" o WHERE o."status" = 'DELIVERED' ${orderFilters}
        GROUP BY TO_CHAR(o."createdAt", 'YYYY-MM-DD')
        UNION ALL
        SELECT 'region', COALESCE(s."region", 'Unspecified'), COUNT(*), SUM(o."total")
        FROM "Order" o LEFT JOIN "Shop" s ON s."id" = o."shopId"
        WHERE o."status" = 'DELIVERED' ${orderFilters}
        GROUP BY COALESCE(s."region", 'Unspecified')
        UNION ALL
        SELECT 'shop', s."name", COUNT(*), SUM(o."total")
        FROM "Order" o JOIN "Shop" s ON s."id" = o."shopId"
        WHERE o."status" = 'DELIVERED' ${orderFilters}
        GROUP BY s."id", s."name"
      `),
      db.$queryRaw<{ name: string; quantity: number | bigint }[]>(Prisma.sql`
        SELECT i."name", SUM(i."quantity") AS quantity
        FROM "OrderItem" i JOIN "Order" o ON o."id" = i."orderId"
        WHERE o."status" = 'DELIVERED' ${orderFilters}
        GROUP BY i."name" ORDER BY quantity DESC LIMIT 10
      `),
      db.$queryRaw<ProductStats[]>(Prisma.sql`
        SELECT COUNT(*) AS products,
          COALESCE(SUM(CASE WHEN "stock" <= 5 THEN 1 ELSE 0 END), 0) AS lowStock
        FROM "Product" ${productFilter}
      `),
      shopId
        ? Promise.resolve([] as Registration[])
        : db.$queryRaw<Registration[]>(Prisma.sql`
            SELECT "role"::text AS role, TO_CHAR("createdAt", 'YYYY-MM') AS month,
              COUNT(*) AS count
            FROM "User" GROUP BY "role", TO_CHAR("createdAt", 'YYYY-MM')
            ORDER BY month
          `),
      shopId
        ? Promise.resolve([])
        : db.destination.findMany({
            select: { name: true, _count: { select: { favorites: true } } },
            orderBy: { favorites: { _count: "desc" } },
            take: 10,
          }),
      db.order.findMany({
        where: { shopId, createdAt: { gte: since } },
        select: {
          id: true,
          recipient: true,
          status: true,
          total: true,
          createdAt: true,
          shop: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);
  const statuses = new Map<string, number>(),
    monthly = new Map<string, number>(),
    daily = new Map<string, number>(),
    regions = new Map<string, number>(),
    sold = new Map<string, number>();
  const trend = new Map<string, number>();
  const topShops = new Map<string, number>();
  const summary = rollups.find((row) => row.kind === "summary");
  for (const row of rollups) {
    const count = Number(row.count),
      amount = Number(row.amount ?? 0);
    if (row.kind === "status") statuses.set(row.label, count);
    if (row.kind === "trend") trend.set(row.label, count);
    if (row.kind === "monthly") monthly.set(row.label, amount);
    if (row.kind === "daily") daily.set(row.label, amount);
    if (row.kind === "region") regions.set(row.label, amount);
    if (row.kind === "shop") topShops.set(row.label, amount);
  }
  for (const row of soldRows) sold.set(row.name, Number(row.quantity));
  const revenue = Number(summary?.amount ?? 0);
  const orderCount = Number(summary?.count ?? 0);
  const averageOrder = orderCount ? Math.round(revenue / orderCount) : 0;
  const products = Number(productStats[0]?.products ?? 0);
  const lowStock = Number(productStats[0]?.lowStock ?? 0);
  const registrationsByRole = new Map<string, number>();
  const touristMonths = new Map<string, number>(),
    sellerMonths = new Map<string, number>(),
    favorites = new Map<string, number>();
  for (const row of registrations) {
    const count = Number(row.count);
    if (row.role === "TOURIST") {
      add(touristMonths, row.month, count);
      add(registrationsByRole, row.role, count);
    }
    if (row.role === "SELLER") {
      add(sellerMonths, row.month, count);
      add(registrationsByRole, row.role, count);
    }
  }
  for (const place of favoritePlaces)
    favorites.set(place.name, place._count.favorites);
  const leaders = [...topShops].sort((a, b) => b[1] - a[1]).slice(0, 10);
  topShops.clear();
  for (const [name, amount] of leaders) topShops.set(name, amount);
  const metrics: [string, ReactNode][] = [
    ["Delivered sales", <Money key="delivered-sales" amount={revenue} />],
    ["This month", <Money key="this-month" amount={monthly.get(new Date().toISOString().slice(0, 7)) || 0} />],
    ["Orders", Number(summary?.count ?? 0)],
    ["Average order value", <Money key="average-order-value" amount={averageOrder} />],
    ["Pending", statuses.get("PENDING") || 0],
    ["Completed", statuses.get("DELIVERED") || 0],
    ["Products", products],
    ["Low stock (≤5)", lowStock],
  ];
  if (!shopId) {
    metrics.push(
      ["Tourists", registrationsByRole.get("TOURIST") || 0],
      ["Sellers", registrationsByRole.get("SELLER") || 0],
    );
  }
  return (
    <section className="stack">
      <h2>{shopId ? "Shop performance" : "Platform analytics"}</h2>
      <form className="filters">
        <label>
          Orders since
          <input
            type="date"
            name="since"
            defaultValue={since?.toISOString().slice(0, 10)}
          />
        </label>
        <button className="button">Apply dates</button>
      </form>
      {!shopId && (
        <div className="grid cards analytics-metrics">
          {metrics.map(([label, value]) => (
            <div className="panel" key={label}>
              <small>{label}</small>
              <h3>{value}</h3>
            </div>
          ))}
        </div>
      )}
      <div className="grid two analytics-chart-grid">
        <Chart
          title="Monthly delivered sales"
          values={monthly}
          money
          kind="line"
        />
        <Chart title="Monthly order volume" values={trend} kind="bar" />
        {!shopId && <Chart title="Most saved destinations" values={favorites} kind="bar" />}
      </div>
      {shopId && (
        <section className="panel">
          <h3>Recent sales and orders</h3>
          {orders.length === 0 && <p>No orders in this period.</p>}
          {!!orders.length && (
            <div className="table-scroll recent-orders-table">
              <table>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <a href={"/seller/orders/" + order.id}>
                          {order.id.slice(-8).toUpperCase()}
                        </a>
                      </td>
                      <td>{order.recipient}</td>
                      <td>{order.createdAt.toISOString().slice(0, 10)}</td>
                      <td><Money amount={order.total} /></td>
                      <td>{order.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </section>
  );
}
