# HeriTrip performance audit

**Audit date:** 2026-12-09

## Summary

The largest measured costs were unbounded dashboard reads and oversized static
photos. Production analytics loaded every matching order and each order's items
before calculating summaries in JavaScript. The homepage also sent large JPEGs
and prefetched many card destinations.

The changes in this audit keep the existing routes, data, and business rules:

- Replaced dashboard full-row reads with SQLite aggregate queries and an
  eight-order recent list.
- Added non-destructive indexes for dashboard, seller inventory, favorites,
  and recent registrations.
- Added WebP display variants for the existing seven static photos and crafts;
  original JPEGs remain available.
- Disabled automatic prefetch for repeated destination, product, order, and
  account detail links. Navigation links and explicit clicks still work.

## Measurement method and limits

- Compared isolated, optimized Next.js production builds on loopback.
- Used the existing SQLite test database as the fixture base. Added 2,500
  synthetic orders and 2,500 items only to a temporary cloned database; the
  application databases were not reset or seeded with synthetic records.
- Warmed routes before timing. Dashboard timings include Next.js rendering,
  authentication, and database work. The separate analytics timing measures
  the old and new query/aggregation paths.
- Browser vitals are single local lab captures, not field data. Real user p75
  values depend on network, device, and production traffic. INP cannot be
  meaningfully inferred from these page-load-only runs.

## Before and after

### Authenticated dashboards with 2,500 orders

Seven requests per route/build; the first request was discarded. Times are
milliseconds.

| Route | Before p50 / p95 | After p50 / p95 |
| --- | ---: | ---: |
| Admin dashboard | 72.0 / 92.3 | 21.9 / 31.7 |
| Seller dashboard | 42.8 / 66.1 | 15.3 / 18.1 |

The old analytics path took **59.6 ms p50 / 76.7 ms p95** to fetch and aggregate
the fixture. The new bounded/aggregated path took **5.2 ms p50 / 9.0 ms p95**.
Both returned 2,500 orders and the same delivered revenue (68,805,000 MMK),
pending count (417), product count (3), and top-seller/product summaries.

### Warm production route and API timings

Local loopback full-response times; one warm-up was discarded, six samples
were used. These low-volume results are directional rather than a production
SLO.

| Route | Before p50 / p95 | After p50 / p95 |
| --- | ---: | ---: |
| `/` | 109 / 141 ms | 103 / 110 ms |
| `/explore` | 109 / 134 ms | 94 / 102 ms |
| `/marketplace` | 71 / 100 ms | 75 / 78 ms |
| `/guide` | 76 / 110 ms | 85 / 93 ms |
| `/translation` | 50 / 80 ms | 46 / 48 ms |
| `/api/auth/session` (valid local session) | 3.64 / 5.29 ms | 3.03 / 4.18 ms |

The broad public-route sample had small variance and no meaningful general
speed-up claim. The dashboard comparison is the stronger server-side result.

### Browser measurements

Single warm local Chromium homepage captures:

| Metric | Before | After |
| --- | ---: | ---: |
| TTFB | 16 ms | 11 ms |
| LCP | 200 ms | 100 ms |
| CLS | 0.0000 | 0.0000 |
| INP | Not measured | Not measured |

The homepage requested 15 RSC resources before and 10 after in the same local
browser setup. This request count is affected by route prefetching and browser
timing; it is not a field-traffic average.

### Images and JavaScript

| Asset set | Before | After | Change |
| --- | ---: | ---: | ---: |
| Seven static JPEGs / WebP display variants | 4,808,732 B | 898,036 B | 81.3% smaller |
| Bagan homepage hero | 1,129,769 B | 69,470 B | 93.8% smaller |

The source JPEGs are retained. The homepage first-load JavaScript remains
119 KiB (103 KiB shared); measured production JavaScript chunks total 927,759 B
raw / 282,065 B gzip. No new client-side libraries were added.

## Audit findings

1. **Next.js configuration:** Next.js 15; `experimental.cpus: 1` constrains
   build workers, not request-time throughput. No image optimizer was configured.
2. **Rendering:** Most route content uses Server Components. Interactive
   navigation, forms, gallery, hero controls, and guide/translation tools are
   client components. The personalized root layout reads the current session,
   so public routes are dynamically rendered; this was preserved rather than
   removing authentication-aware navigation.
3. **Prisma/SQLite:** The seeded test database has only a few records and no
   real order history, so it cannot represent production growth. The dashboard
   previously transferred all matching orders and nested order items into Node.
4. **Indexes:** Before the migration, SQLite reported `SCAN Order` for a
   status/date filter. Afterward it uses `Order_status_createdAt_idx`. The new
   product and favorite plans use `Product_shopId_status_idx` and the covering
   `Favorite_destinationId_userId_idx`.
5. **Authentication/API:** JWT sessions still check current user/version in
   SQLite. The catch-all POST API persists rate-limit buckets; this audit did
   not weaken rate limiting or authentication. A local session endpoint was
   timed; external-provider POSTs were not issued.
6. **External services:** AI guide and translation call the configured
   provider only after a user submits a request, with a 12-second timeout.
   Provider latency was not measured to avoid making third-party requests.
7. **CSS/fonts:** Global CSS uses local WOFF2 fonts with `font-display: swap`;
   no external font request or layout shift was observed in the local browser
   capture.
8. **Repeated requests:** Next.js link prefetching on repeated card/table
   detail links caused unnecessary RSC work. Prefetch is now off for those
   repeated links and remains available through normal navigation after click.

## Rollout and follow-up

- Apply the additive indexes to the active SQLite database with
  `npm run prisma:migrate`. This migration only creates indexes; it does not
  delete or rewrite application records. It was applied and verified on the
  isolated audit database.
- Collect real-user LCP, CLS, and INP after deployment before setting targets.
- Re-run the dashboard benchmark with a representative copy of production
  data before considering further query or cache changes.
