# HeriTrip database setup

HeriTrip uses PostgreSQL in local and deployed environments. The server shares the Prisma client in `lib/db.ts`. NextAuth uses existing hashed passwords and a server-side session secret.

## Local setup

For a fresh checkout, copy `.env.example` to `.env`, configure a PostgreSQL `DATABASE_URL`, set a random `NEXTAUTH_SECRET` and choose a unique `DEMO_PASSWORD` (12–72 bytes). Preserve an existing environment file and its secrets.

```sh
npm ci
npm run prisma:migrate
npm run prisma:generate
npm run dev
```

To add demo records to a disposable development database, set `ALLOW_DEMO_SEED=true` and run `npm run prisma:seed`.

Open http://localhost:3000. The seed provisions demo accounts and missing catalog entries. Existing inventory and passwords are preserved. Run `npm run prisma:studio` for local inspection.

## Schema

User owns a Shop, Favorites, CartItems and Checkouts. Favorite joins User and Destination. Shop owns Products and receives Orders. Checkout groups one Order per shop. OrderItem keeps the purchased name, quantity and price, and StatusChange records fulfillment history. RateBucket holds request counts. Prisma exposes PostgreSQL enums, JSON galleries and Decimal totals.

## Migrations and recovery

Run `npx prisma migrate status` to inspect history. Use `npm run prisma:migrate` for local schema development and `npm run db:migrate` to apply committed migrations in deployment environments. Regenerate Prisma Client and restart Next.js after changing schema or database configuration. Use the PostgreSQL provider's managed backups and point-in-time recovery for production data.

## Verification and deployment

For browser verification, use a disposable PostgreSQL database in both the server and test terminals, migrate it, and optionally seed it with `ALLOW_DEMO_SEED=true`. Run `npm run build`, `npm start` and the browser checks from a second terminal.

## Vercel production

Configure these variables in Vercel Project Settings → Environment Variables before deploying:

- `DATABASE_URL`: a PostgreSQL connection string beginning with `postgresql://`; add the provider's required SSL parameters.
- `NEXTAUTH_SECRET`: a strong random secret that remains stable across deployments. `AUTH_SECRET` is supported as a fallback.
- `NEXTAUTH_URL`: the canonical HTTPS deployment URL, for example `https://example.com`.

Set the Vercel Build Command to `npm run vercel-build`. It generates Prisma Client, applies committed PostgreSQL migrations with `prisma migrate deploy`, and then builds Next.js. Do not use a `file:` SQLite URL on Vercel.
