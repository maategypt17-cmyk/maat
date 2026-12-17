# MAAT (ماعت)

Curated luxury storefront for Egypt. Built on Next.js 15 App Router, TypeScript (strict), Tailwind CSS v4, `next-intl` (`/ar` default RTL, `/en` LTR), Firebase Firestore & Auth, Paymob card settlement, and Cairo working-day delivery calculation.

## Principles

- **Calm and exact**: One ground (`#F6F2EA`), one surface (`#EFEAE0`), one ink (`#171614`), one bronze accent (`#785A32`), generous whitespace, hairline rules, no promotional clutter.
- **Honest empty state**: No invented products, prices, reviews, or delivery windows. Until a live product is published at `/admin`, the storefront renders an honest empty state.
- **Verified delivery dates**: Every live product requires `deliveryMinDays` and `deliveryMaxDays`. Customers see a computed arrival date in `Africa/Cairo` working days (Sunday–Thursday).
- **Hardened Firestore security rules**: Public reads are restricted to `live` products, `settings/store`, and individual `order_tracking/{orderNumber}_{phoneLast4}` documents; orders, demands, newsletter subscriptions, and customer accounts obey strict schema and ownership rules.

## Local Development

1. Copy `.env.example` to `.env.local` and populate Firebase and optional Paymob credentials.
2. Install dependencies: `npm install`
3. Run development server on port 3000: `npm run dev`
4. Run unit tests, typecheck, lint, security rules lint, and build:
   - `npm run test`
   - `npx tsc --noEmit`
   - `npx eslint .`
   - `npx eslint firestore.rules`
   - `npm run build`

## Production Health & Keepalive (Render)

- **Health endpoint**: `GET /api/health` checks connectivity to Firestore (`test/connection`) with `Cache-Control: no-store` and returns HTTP `200` (`{ ok: true, firestore: 'reachable' }`) or HTTP `503` if Firestore is unreachable.
- **Keepalive ping**: If hosting on a Render free/starter web service that spins down on inactivity, configure an external cron monitor (e.g. UptimeRobot or cron-job.org) to send a `GET` request to `https://<your-domain>/api/health` every **10 minutes**.
