# MAAT Storefront Architecture

## Stack

- **Framework**: Next.js 15 App Router, React 19, TypeScript (`strict: true`).
- **Styling**: Tailwind CSS v4 with CSS design tokens (`#F6F2EA` ground, `#171614` ink, `#8A6A3E` accent).
- **Typography**: Self-hosted `IBM Plex Sans Arabic` and `Inter` via `@fontsource` (zero runtime font CDN calls). Latin numerals enforced in both locales via `Intl.NumberFormat('ar-EG-u-nu-latn')` and `Intl.NumberFormat('en-EG')`.
- **i18n**: `next-intl` with `/ar` (default, `dir="rtl"`) and `/en` (`dir="ltr"`), static message catalogs in `messages/ar.json` and `messages/en.json`, and `hreflang` alternates (`ar-EG`, `en`, `x-default` -> `/ar`) on every route.
- **Data & Security**:
  - `firestore.rules` denies all client reads and writes (`allow read, write: if false`).
  - All Firestore reads/writes happen strictly on the server via `firebase-admin` (`src/lib/firebase-admin.ts`).
  - `/admin` routes verify an `HttpOnly; Secure; SameSite=None; Partitioned` HMAC-signed session cookie minted after `firebase-admin` `verifyIdToken()` confirms the user's email matches `ADMIN_ALLOWLIST_EMAIL`.
- **Order & Payment Flow**:
  - Client checkout generates a UUID `idempotencyKey` and posts to `POST /api/orders`.
  - Server computes `subtotal`, `shipping`, `codFee`, `total`, `promisedDeliveryDate` (in `Africa/Cairo` working days), and `costSnapshot` from the authoritative Firestore `products` and `offers` documents inside a transaction keyed by `idempotencyKey`.
  - **COD**: Creates the order immediately with `paymentStatus: "pending"` and redirects to confirmation.
  - **Card (Paymob)**: Creates the order with `paymentStatus: "pending"` and returns a Paymob hosted iframe URL (or mock verification URL when `PAYMOB_API_KEY` is unset). Only `POST /api/webhooks/paymob`, after HMAC-SHA512 signature verification, transitions `paymentStatus` to `"paid"`.
- **Tracking & Courier (Bosta)**:
  - `POST /api/webhooks/bosta` ingests courier events into `tracking_events/{id}` and `orders/{id}/events/{eventId}`.
  - `/tracking` evaluates real courier events and flags delayed parcels when `now > promisedDeliveryDate` and status is not `delivered`.

## Shared Contract

The storefront writes `orders/{id}` and reads `products/{id}`, `offers/{id}`, `settings/guardrails`, `tracking_events/{id}`, and `orders/{id}/events/{eventId}` matching `CONTRACT.md` verbatim so the external fulfillment engine consumes orders directly from Firestore.
