# HeriTrip

HeriTrip is a Myanmar heritage guide and handicraft marketplace. Follow [PostgreSQL setup](DATABASE_SETUP.md) to configure the project. The app uses Next.js App Router, TypeScript, Tailwind, NextAuth, Zod, Prisma and PostgreSQL. Start the configured workspace with `npm run dev`.

## Local setup

For a fresh checkout, copy `.env.example` to `.env`, set the session secret and demo password, then run the commands below. Keep the existing environment and credentials when upgrading.

```sh
npm ci
npm run db:migrate
npm run db:generate
npm run db:seed
npm run dev
```

Open http://localhost:3000. For a production build use `npm run build` followed by `npm start`.

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection URL. Vercel deployments must use a `postgresql://` URL with SSL when required by the provider. |
| `NEXTAUTH_URL` | Canonical app origin, including port. Use HTTPS for a deployed instance. |
| `NEXTAUTH_SECRET` | Required random server-side session secret shared across Vercel instances. `AUTH_SECRET` is accepted as a fallback. |
| `DEMO_PASSWORD` | Password given to demo accounts on initial provisioning. Use 12–72 bytes. |
| `ALLOW_DEMO_SEED` | Set to `true` only when intentionally seeding a non-production PostgreSQL database. |
| `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL` | Optional credentials, model and base URL for an OpenAI-compatible chat-completions service. The defaults use OpenAI and `gpt-4o-mini`. |
| `UPLOAD_DRIVER`, `UPLOAD_DIR` | Use `local` with persistent disk storage, defaulting to `.local/uploads`. |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_PUBLIC_BASE_URL` | For `UPLOAD_DRIVER=s3`, configure a bucket, its region and the public HTTPS URL for reading image objects. Set an endpoint for S3-compatible storage. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` | Supply through the deployment secret store if using static S3 credentials. The AWS SDK also supports a workload role. |
| `TRUST_PROXY` | Set to `1` only behind a reverse proxy that overwrites `X-Real-IP` and prevents direct client access. Otherwise public requests share a database-backed rate limit. |

Guide and Translation work immediately in **Demo mode** when the provider key is empty. Select a suggested history question or travel phrase. Unsupported demo requests show an availability message. Live guide requests include published destination text and up to six previous chat messages. Chat history stays in the current browser tab. The provider does not receive order or account records.

The local image endpoint validates file contents, enforces size and pixel limits, removes metadata and stores WebP output. A seller can also enter an HTTPS image URL. S3 uploads use the server’s credential chain and require write permission for the configured bucket.

## Demo accounts and catalog

| Account | Access |
| --- | --- |
| `tourist@haritrip.test` | Saved places, shopping and order tracking |
| `seller@haritrip.test` | Bagan Lacquer Studio |
| `weaver@haritrip.test` | The Loom House |
| `admin@haritrip.test` | Seller review, listing moderation, destination publishing, account status and platform orders |

Use the `DEMO_PASSWORD` from your local environment. Public registration always creates a tourist. Approval of a seller application grants the seller role. The seed requires `ALLOW_DEMO_SEED=true`, a PostgreSQL URL and a non-production environment. Reruns insert missing demo records and preserve existing passwords, stock and edits.

The demo catalog contains three heritage destinations, two shops and three crafts. The fictional product illustrations were generated for this demo. Destination records link to their historical source and photograph attribution.

| Destination | History | Photo and license |
| --- | --- | --- |
| Bagan | [UNESCO World Heritage Centre](https://whc.unesco.org/en/list/1588/) | [Chinh Le Duc, Temples and hot air balloons](https://commons.wikimedia.org/wiki/File:Temples_and_hot_air_balloons._(Unsplash).jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Shwedagon Pagoda | [Myanmar’s UNESCO tentative-list submission](https://whc.unesco.org/en/tentativelists/6367/) | [mydaydream89, OpenMyanmar Photo Project](https://commons.wikimedia.org/wiki/File:Shwedagon_Pagoda_in_Yangon.jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Kuthodaw Pagoda | [UNESCO Memory of the World nomination](https://media.unesco.org/sites/default/files/webform/mow001/myanmar_kuthodaw.pdf) | [Gerd Eichmann, Mandalay-Kuthodaw-52-Stupas-gje](https://commons.wikimedia.org/wiki/File:Mandalay-Kuthodaw-52-Stupas-gje.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

Bagan’s gallery also includes Dhammayangyi Temple, photographed by Justin Vidamo. Photos are resized or cropped to fit the layout. The Kuthodaw photograph and its resized versions retain CC BY-SA 4.0. [Dhammayangyi photograph](https://commons.wikimedia.org/wiki/File:Dhammayangyi_Temple_at_Bagan,Myanmar.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)

## Hackathon walkthrough

1. Register a tourist, search Explore for Bagan, read its history and save it. Open Saved places from Profile.
2. Add one Bagan lacquerware bowl and one handwoven scarf. Review the two shop subtotals and place a cash-on-delivery order. The seeded prices total **58,000 MMK** across the two orders.
3. Sign in as the lacquer seller in another browser profile. Open Seller dashboard → Seller orders, confirm the bowl order and refresh the tourist’s order details.
4. Apply to sell with a fresh tourist account. As admin, approve the application. In the new seller’s dashboard, upload a product image and submit the listing as PENDING. Approve it in Listing moderation and find it in Marketplace.
5. Open AI Guide and choose the Bagan history question. In Translation choose “Thank you”, translate, swap the languages and translate again.

## Checkout behavior

Checkout revalidates stock and prices, creates one order per shop and updates inventory in the same transaction. A retry with the same checkout key returns the original purchase. Each order item retains its purchase price.

Sellers can advance their shop’s orders through pending, confirmed, processing, shipped and delivered. Buyers and the fulfilling seller can cancel before shipment. A conditional status update and stock restoration share one transaction. Archived listings and suspended shops are excluded from new purchases. Authorized buyers, fulfilling sellers and admins can access delivery details on an individual order.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

With the local seeded application running in demo mode and `UPLOAD_DRIVER=local`, open a second terminal and run the end-to-end checks. The test uses installed Chrome or Edge on Windows. Elsewhere set `CHROME_PATH` to a Chromium executable or install the Playwright browser first.

```sh
npx playwright install chromium
npm run test:flows
npm run test:provider
```

The flow suite uses unique test accounts and products, exercises browser screens and authenticated endpoints, and removes its fixtures afterward. It checks split orders, cross-shop access, simultaneous last-item purchases, duplicate requests, price changes, cancellation, publishing, suspended sessions, desktop/mobile layouts, keyboard focus and demo language tools. Screenshots are written to the ignored `.local/verification` directory. Set `TEST_BASE_URL` if the local application uses another port.

## Deploy

In Vercel, configure `DATABASE_URL`, `NEXTAUTH_SECRET` and `NEXTAUTH_URL`. Use `npm run vercel-build` so Prisma Client is generated and PostgreSQL migrations are applied before the Next.js build. See [Database setup and deployment](DATABASE_SETUP.md).

## Maps and operations

View map uses a live OpenStreetMap embed with a marker at the stored coordinates. Tile loading needs internet access. Existing demo login email addresses retain their original domain. Sellers can submit through registration or Profile. Buy now sets one unit of the chosen product in the cart and opens the combined checkout review. Sales charts count delivered order value. Inventory and application history begin with the operations migration.
