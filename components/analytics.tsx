import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { mmk } from "@/lib/catalog";

function add(group: Map<string, number>, key: string, value = 1) {
  group.set(key, (group.get(key) || 0) + value);
}
function Chart({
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
  const entries = Array.from(values);
  const max = Math.max(1, ...values.values());
  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  const points = entries.map(([, value], index) => {
    const x = entries.length < 2 ? 300 : 24 + (index * 552) / (entries.length - 1);
    const y = 176 - (value / max) * 148;
    return [x, y] as const;
  });
  const line = points.map(([x, y]) => `${x},${y}`).join(" ");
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
                    {money ? mmk(entries[index][1]) : entries[index][1]}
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
            {money ? mmk(entries[entries.length - 1][1]) : entries[entries.length - 1][1]}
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
            {entries.reduce(
              (segments, [name, value], index) => {
                const length = total ? (value / total) * 276.46 : 0;
                segments.push(
                  <circle
                    key={name}
                    cx="60"
                    cy="60"
                    r="44"
                    className={`donut-segment donut-segment-${index % 4}`}
                    strokeDasharray={`${length} ${276.46 - length}`}
                    strokeDashoffset={-segments.reduce(
                      (sum, segment) => sum + segment.length,
                      0,
                    )}
                  >
                    <title>
                      {name}: {value.toLocaleString()} (
                      {Math.round((value / total) * 100)}%)
                    </title>
                  </circle>,
                );
                segments.push({ length });
                return segments;
              },
              [] as Array<React.ReactElement | { length: number }>,
            ).filter((segment): segment is React.ReactElement =>
              React.isValidElement(segment),
            )}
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
                <b>{money ? mmk(value) : value.toLocaleString()}</b>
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
        SELECT 'status', o."status", COUNT(*),
          SUM(CASE WHEN o."status" = 'DELIVERED' THEN o."total" ELSE 0 END)
        FROM "Order" o WHERE 1 = 1 ${orderFilters} GROUP BY o."status"
        UNION ALL
        SELECT 'trend', strftime('%Y-%m', o."createdAt"), COUNT(*),
          SUM(CASE WHEN o."status" = 'DELIVERED' THEN o."total" ELSE 0 END)
        FROM "Order" o WHERE 1 = 1 ${orderFilters} GROUP BY strftime('%Y-%m', o."createdAt")
        UNION ALL
        SELECT 'monthly', strftime('%Y-%m', o."createdAt"), COUNT(*), SUM(o."total")
        FROM "Order" o WHERE o."status" = 'DELIVERED' ${orderFilters}
        GROUP BY strftime('%Y-%m', o."createdAt")
        UNION ALL
        SELECT 'daily', strftime('%Y-%m-%d', o."createdAt"), COUNT(*), SUM(o."total")
        FROM "Order" o WHERE o."status" = 'DELIVERED' ${orderFilters}
        GROUP BY strftime('%Y-%m-%d', o."createdAt")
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
            SELECT "role" AS role, strftime('%Y-%m', "createdAt") AS month,
              COUNT(*) AS count
            FROM "User" GROUP BY "role", strftime('%Y-%m', "createdAt")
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
  const metrics: [string, string | number][] = [
    ["Delivered sales", mmk(revenue)],
    ["This month", mmk(monthly.get(new Date().toISOString().slice(0, 7)) || 0)],
    ["Orders", Number(summary?.count ?? 0)],
    ["Average order value", mmk(averageOrder)],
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
      <p>
        Sales show delivered order value by order date in UTC. Cash collection
        is tracked outside HeriTrip.
      </p>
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
      <div className="grid cards">
        {metrics.map(([label, value]) => (
          <div className="panel" key={label}>
            <small>{label}</small>
            <h3>{value}</h3>
          </div>
        ))}
      </div>
      <div className="grid two">
        <Chart
          title="Monthly delivered sales"
          values={monthly}
          money
          kind="line"
        />
        <Chart title="Monthly order volume" values={trend} />
        {!shopId && (
          <Chart title="Top shops by delivered sales" values={topShops} money />
        )}
        <Chart title="Orders by status" values={statuses} kind="donut" />
        <Chart
          title="Best-selling products · units"
          values={new Map([...sold].sort((a, b) => b[1] - a[1]).slice(0, 10))}
        />
        {shopId ? (
          <Chart title="Daily delivered sales" values={daily} money />
        ) : (
          <>
            <Chart title="Sales by shop region" values={regions} money />
            <Chart title="Tourist registrations" values={touristMonths} />
            <Chart title="Seller account registrations" values={sellerMonths} />
            <Chart title="Most saved destinations" values={favorites} />
          </>
        )}
      </div>
      <section className="panel">
        <h3>{shopId ? "Recent sales and orders" : "Recent orders"}</h3>
        {orders.length === 0 && <p>No orders in this period.</p>}
        {orders.map((o) => (
          <div className="line row spread" key={o.id}>
            <a href={(shopId ? "/seller" : "/admin") + "/orders/" + o.id}>
              <b>{o.id.slice(-8).toUpperCase()}</b>
              <br />
              {shopId ? o.recipient : o.shop.name}
            </a>
            <span>{o.status} · {mmk(o.total)}</span>
          </div>
        ))}
      </section>
    </section>
  );
}
