# MAAT (ماعت)

Curated luxury storefront for Egypt. Built on Next.js 15 App Router, TypeScript (strict), Tailwind CSS v4, `next-intl` (`/ar` default RTL, `/en` LTR), Firebase Admin SDK (server-only Firestore), Firebase Auth email-link admin gate, Paymob card checkout, and Bosta cash-on-delivery tracking.

## Principles

- **Calm and exact**: One ground (`#F6F2EA`), one ink (`#171614`), one accent (`#8A6A3E`), generous whitespace, hairline rules, no promotional clutter.
- **Honest empty state**: No invented products, prices, reviews, or delivery windows. Until a live product is published at `/admin`, the storefront renders an honest empty state.
- **Demand-first delivery dates**: Every live product requires `deliveryMinDays` and `deliveryMaxDays`. Customers see a computed arrival date in `Africa/Cairo` working days, never pre-order language or countdowns.
- **Zero-trust client Firestore**: Firestore security rules deny every client read and write. All database access executes on the server through `firebase-admin`.

## Local Development

1. Copy `.env.example` to `.env.local` and populate Firebase and integration credentials.
2. Install dependencies: `npm install`
3. Run development server on port 3000: `npm run dev`
4. Run typecheck, lint, unit tests, and build:
   - `npx tsc --noEmit`
   - `npm run lint`
   - `npm run test`
   - `npm run build`
