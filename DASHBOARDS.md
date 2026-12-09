# HeriTrip management dashboards

## What changed

The login form used a shared Profile fallback. The server now looks up the authenticated account and routes ordinary sign-ins to the tourist, seller or admin landing page. A sign-in initiated from a protected page retains its internal return path. Server authorization checks the active database account and session version on each protected operation.

The original seller page combined unrelated management forms, and admin navigation exposed only a subset of available tools. Both roles now have dedicated navigation, settings and an overview. The original dashboard entry points still work.

| Workspace | Functions |
| --- | --- |
| Admin accounts | Search, status filters and pagination for tourists and applicants/sellers. Details show purchase history, shop inventory and seller orders. Suspend/reactivate controls preserve account history. |
| Seller applications | Review applications, approve or reject with feedback, see decisions and grant seller privileges transactionally. |
| Heritage | Create and edit destinations, upload attributed photographs, edit history and cultural material, publish, archive or delete. Historical edits submitted for review move the destination to draft. Approval publishes it and rejection archives it with the reason. |
| Listings and review | Search by product or shop, filter by status, edit listing details, review submissions and archive listings. A shared queue records decisions for applications, products and heritage drafts with the responsible administrator and UTC time. |
| Admin orders and analytics | Search and filter orders, inspect buyer, shop, items, delivery and status history, or cancel eligible orders. Analytics include registrations, order volume, sales trends, popular destinations, top products and shops. |
| Seller | Manage the approved shop, logo and cover. Create, upload, edit, archive and delete eligible products. Search products and inventory, inspect stock history and apply stock updates with a concurrent-change check. |
| Seller orders, sales and analytics | Fulfill the shop's orders, track status history, and inspect delivered sales with an order-date filter. Order, sales and stock queries use the signed-in seller's shop. |
| Tourist | The tourist landing page retains profile, saved places, orders, cart and seller applications. |

## Database and API

Migration `202612090003_dashboards` adds nullable `Shop.logo` and an indexed `ModerationDecision` table with a reviewer foreign key. Each approval/rejection and its decision record share a transaction. Earlier application events remain available. The migration was deployed to the separate test database first, then to the application database. SQLite backups for both databases are in `.local/`. All original application fields and rows matched the application backup, including password hashes. Integrity and foreign-key checks passed.

| POST endpoint | Change |
| --- | --- |
| `/api/admin/history` | Save a historical-content draft for review |
| `/api/admin/heritage` | Approve or reject a draft and record the reviewer |
| `/api/admin/edit-product` | Edit name, category, description and price |
| `/api/admin/cancel-order` | Cancel before shipment and restore stock using existing transaction rules |
| `/api/seller/stock` | Update owned stock conditionally and retain inventory history |
| `/api/admin/application`, `/api/admin/listing` | Record reviewer and decision alongside approval or rejection |
| `/api/upload`, `/api/seller/shop`, `/api/register` | Support administrator photo uploads, seller logos and application region |

## Verification and operating limits

Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Browser and API integration tests use the production server with both server and runner pointed at `file:./test.db`. Run `npm run test:flows` for the three user journeys and `npm run test:provider` for language-provider outages. The flow suite creates and removes its test fixtures and saves admin and seller screenshots in `.local/verification/`.

Sales use delivered order value by order date. Cash on delivery is the only payment method. Cash collection and financial refunds are handled outside the app. Reviewer attribution starts when the migration is applied, and the app does not invent reviewers for past decisions.

## Source files created or modified

New dashboard pages and shared components are listed alongside the existing code they integrate with. Database binaries, generated Prisma Client and Next.js build output are excluded.

- `app/account/page.tsx`
- `app/admin/accounts/[id]/page.tsx`
- `app/admin/accounts/page.tsx`
- `app/admin/analytics/page.tsx`
- `app/admin/dashboard/loading.tsx`
- `app/admin/dashboard/page.tsx`
- `app/admin/destinations/page.tsx`
- `app/admin/history/page.tsx`
- `app/admin/layout.tsx`
- `app/admin/listings/page.tsx`
- `app/admin/page.tsx`
- `app/admin/reviews/page.tsx`
- `app/admin/settings/page.tsx`
- `app/api/[...path]/route.ts`
- `app/api/upload/route.ts`
- `app/become-a-seller/page.tsx`
- `app/globals.css`
- `app/profile/page.tsx`
- `app/seller/[section]/loading.tsx`
- `app/seller/[section]/page.tsx`
- `app/seller/layout.tsx`
- `app/seller/page.tsx`
- `app/seller/settings/page.tsx`
- `app/shops/[id]/page.tsx`
- `app/tourist/page.tsx`
- `components/analytics.tsx`
- `components/dashboard-shell.tsx`
- `components/destination-form.tsx`
- `components/forms.tsx`
- `components/moderate.tsx`
- `components/order-detail.tsx`
- `components/seller-workspace.tsx`
- `components/shop-image.tsx`
- `lib/forms.ts`
- `lib/manage.ts`
- `lib/next-path.ts`
- `lib/orders.ts`
- `prisma/migrations/202612090003_dashboards/migration.sql`
- `prisma/schema.prisma`
- `tests/flows.ts`
- `DASHBOARDS.md`
