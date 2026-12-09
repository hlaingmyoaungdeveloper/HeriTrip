# HeriTrip upgrade and verification

## Database repair

The Prisma schema defines both `User` and `Destination`. The configured SQLite URL, `file:./index.db`, resolves relative to `prisma/schema.prisma`. The original pre-repair copy of that file was zero bytes. Prisma could open it, but the initial migration had yet to create its tables. That caused P2021 on the first user and destination queries.

The initial migration created the application tables. Before the subsequent upgrade, SQLite backups captured the populated application and test databases under `.local/`. The locations and history migration added optional shop fields, product origins and creation dates, and two event tables. Database triggers record stock changes and seller application decisions in the transaction that makes the change. Existing products with unknown creation dates retain a null date.

Both migrations are applied to the application database. Read-only SQLite checks found all 13 Prisma model tables, a successful integrity check and zero foreign-key violations. A comparison using the original columns of every application table matched all pre-upgrade rows, including four users, two shops, three destinations and three products. Authentication hashes were included in the comparison. The test seed also produced an identical database dump when rerun.

## Application audit and changes

| Area | Starting point | Implemented or retained |
| --- | --- | --- |
| Accounts | Credentials authentication, server-side roles and an existing seller application flow | Tourist and seller registration, confirmation field, pending shop creation, review feedback and history. Existing demo email addresses and sessions use their original identifiers. |
| Destinations | Published heritage pages, photos, favorites and external map links | Search, region/category filters, sorting, pagination, loading and clear controls. In-app destination and shop maps use stored coordinates for the marker and viewport. |
| Marketplace | Listings, moderation and cart checkout | Product origin, regional and seller filters, price and newest sorting, stock filters, direct purchase actions and shop location details. |
| Sellers | Product submissions, inventory quantities and order fulfillment | Editable shop image and location, product origins, inventory history, low-stock alerts, stale-stock edit detection, deletion of unused listings and shop-specific sales charts. |
| Administration | Account controls, destination publishing, seller and product review | Searchable application decisions, listing archival, destination deletion and category renaming, order search and analytics for sales, registrations and saved places. |
| Orders | Multi-shop checkout and cash on delivery | Server-side price and stock validation, purchase-time snapshots, idempotency, transaction-safe stock restoration, seller isolation and order status history. |
| Language tools | Guide and translation with optional provider | Session history, destination context, bidirectional demo translation and visible feedback on provider outages. |

## Files

- Added the locations/history SQL migration, map route under `app/map/[kind]/[id]`, browse loading components, `components/analytics.tsx` and `components/shop-image.tsx`.
- Updated `prisma/schema.prisma`, `prisma/seed.ts`, package metadata, README and database setup guidance.
- Updated catalog, product, shop, seller and admin pages, shared forms, navigation branding, search controls, catalog cards, order details and styles.
- Updated the API dispatcher, form validation, catalog queries, seller/admin operations and browser checks in `tests/flows.ts`.

## Verification

| Command or check | Coverage |
| --- | --- |
| Prisma migration deployment, `npx prisma migrate status`, `npx prisma validate`, Prisma Client generation | Applied migration history, SQLite schema and generated client |
| SQLite online backup, original-row comparisons, integrity and foreign-key checks | Existing application records and relationships |
| `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` | TypeScript, ESLint, five unit tests and the production Next.js build |
| `npm run test:flows` against a production server using `file:./test.db` | Registration, maps, search and clear, approvals and rejection, product editing/deletion, stale stock, uploads, Buy now, two-shop MMK checkout, last-item competition, replayed checkout, cancellation, dashboards, mobile layouts and demo language tools |
| `npm run test:provider` | Guide and translation pending states and simulated HTTP 503 response |
| `npm run db:seed` on the populated test database | Repeatability and preservation of existing records |

The browser checks exercise local image storage and a local provider failure. Live AI responses, S3 deployment and external OpenStreetMap tile availability depend on external services. The map checks verify the application route, iframe and stored marker coordinates. Revenue uses delivered order value, and cash collection is handled outside the application.
