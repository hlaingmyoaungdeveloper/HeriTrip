# HeriTrip database setup

SQLite stores application data on disk. Prisma resolves `file:./index.db` relative to `prisma/schema.prisma`, giving the database path `prisma/index.db`. The server shares the Prisma client in `lib/db.ts`. NextAuth uses existing hashed passwords and the server session secret.

## Local setup

For a fresh checkout, copy `.env.example` to `.env`, set a random `NEXTAUTH_SECRET` and a unique `DEMO_PASSWORD` (12–72 bytes), and keep `DATABASE_URL="file:./index.db"`. Preserve an existing environment file and its secrets.

```sh
npm ci
npm run prisma:migrate
npm run prisma:generate
npm run prisma:seed
npm run dev
```

Open http://localhost:3000. The seed provisions demo accounts and missing catalog entries. Existing inventory and passwords are preserved. Run `npm run prisma:studio` for local inspection.

## Schema

User owns a Shop, Favorites, CartItems and Checkouts. Favorite joins User and Destination. Shop owns Products and receives Orders. Checkout groups one Order per shop. OrderItem keeps the purchased name, quantity and price, and StatusChange records fulfillment history. RateBucket holds request counts. Prisma exposes typed enums, JSON galleries and Decimal totals. SQLite serializes write transactions during checkout.

## Migrations and recovery

Run `npx prisma migrate status` to inspect history and `npm run prisma:migrate` to apply pending migrations. The deploy helper opens the SQLite file in append mode so a fresh workspace can initialize it safely. P2021 means the client connected but could not find the requested table. Check the resolved database path, migration status and the environment of the running process. Regenerate Prisma Client and restart Next.js after changing schema or database configuration.

Stop database writers before making a file backup. Use SQLite's backup API or the sqlite3 CLI command `.backup private-backup.db` to capture committed data, including WAL contents. Store backups privately along with a backup of local uploads. For restoration, stop the app, retain the current database and its sidecar files together, then restore the verified backup at the configured path. Check `PRAGMA integrity_check` and `PRAGMA foreign_key_check` before restarting.

## Verification and deployment

For browser verification, set DATABASE_URL to file:./test.db in both the server terminal and test terminal, then migrate and seed that disposable file. Run npm run build, npm start and (in the second terminal) npm run test:flows. Run npm run test:provider to check provider outages. Production needs a single persistent writable database volume, regular backups, HTTPS and production session secrets. Apply migrations before starting the new application version.
