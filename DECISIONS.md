# Architectural & Design Decisions

- **Color palette**: Ground `#F6F2EA` (warm limestone), ink `#171614` (basalt), accent `#8A6A3E` (aged bronze), hairline `rgba(23, 22, 20, 0.14)` for WCAG AA contrast across both locales.
- **Locale routing**: `/ar` is default (`dir="rtl"`) and `/en` is secondary (`dir="ltr"`), with `/` redirecting to `/ar` and `x-default` pointing to `/ar`.
- **Egyptian working days**: Computed in `Africa/Cairo` skipping Friday and Saturday so promised delivery dates reflect real local courier dispatch.
- **Shipping & COD fees**: 75 EGP for Cairo and Giza, 110 EGP for other Egyptian governorates, and 35 EGP COD collection fee on cash-on-delivery orders.
- **Firebase Starter-Tier SDK**: Uses client-side Firebase Modular SDK with hardened starter-tier `firestore.rules` (live products readable, orders PII admin-only, non-PII `order_tracking/{orderNumber}` single-doc lookup, open-create `demands`) per user decision before upgrading to server-side Admin SDK.
- **Currency switcher**: Header supports `EGP`, `USD`, `SAR`, and `AED` display conversion (`Intl.NumberFormat('ar-EG-u-nu-latn')` / `'en-EG'`) using transparent static reference rates (`1 EGP = 0.02 USD / 0.075 SAR / 0.0734 AED`), while authoritative order ledger totals settle in EGP.
- **Category structure for collection**: Collections derive from live `products` categories with filters for size, colour, and destination shipping country (`EG_CAIRO`, `EG_OTHER`, `SA`, `AE`, `INTL`).
- **Admin allowlist**: Single operator email configured via `ADMIN_ALLOWLIST_EMAIL` (defaulting to `maategypt17@gmail.com` if unset in local preview) verified through Firebase Auth email-link and server-side session cookie.
- **Order tracking privacy**: Public order lookup requires both order ID and customer phone number so unauthenticated visitors cannot enumerate other customers' addresses.
- **Product specifications & reviews**: Stored as optional structured arrays/fields on `products/{id}` (material, dimensions, boxContents, reviews) without breaking the base schema contract, and omitted cleanly when absent.
- **Missing integration keys**: Unset `PAYMOB_*` or `BOSTA_*` env vars activate deterministic mock mode with `SKIPPED` status in verification rather than hardcoding credentials.
- **Font delivery**: Self-hosted `@fontsource/ibm-plex-sans-arabic` and `@fontsource/inter` bundled directly so zero runtime requests go to external font CDNs.
