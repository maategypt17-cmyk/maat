# Architectural & Design Decisions

- **Color palette**: Ground `#F6F2EA` (warm limestone), ink `#171614` (basalt), accent `#785A32` (aged bronze), hairline `rgba(23, 22, 20, 0.14)` for WCAG AA contrast across both locales.
- **Typography**: Self-hosted `Cormorant Garamond` and `Amiri` display faces paired with `Inter` and `IBM Plex Sans Arabic` body fonts (`@fontsource/*`), zero runtime font CDNs, Latin digits across both locales.
- **Locale routing**: `/ar` is default (`dir="rtl"`) and `/en` is secondary (`dir="ltr"`), with `/` redirecting to `/ar`, `x-default` pointing to `/ar`, and clean `SUPPORTED_LOCALES_META` structure ready for a third locale.
- **Markets ordered shortest-shipping-first**: `EG_CAIRO -> EG_OTHER -> AE -> SA -> INTL`, with `Africa/Cairo` Sunday–Thursday working-day calculation and Standard vs Express shipping methods.
- **Shipping & COD fees**: 75 EGP standard for Cairo and Giza (+80 EGP express), 110 EGP standard for other Egyptian governorates (+95 EGP express), and 35 EGP COD collection fee on Egypt cash-on-delivery orders.
- **Paymob card checkout visibility**: Card payment controls remain hidden when `PAYMOB_API_KEY`, `PAYMOB_IFRAME_ID`, and `PAYMOB_HMAC_SECRET` are unset so customers never reach a disconnected payment path.
- **Live EGP FX conversion**: `/api/rates` fetches live EGP FX rates (cached 1h) with graceful fallback parity and explicit source attribution, while authoritative order settlements always record in EGP.
- **Order tracking privacy**: Customer tracking requires both `orderNumber` and the last 4 digits of the phone number (`order_tracking/{orderNumber}_{phoneLast4}`), preventing unauthenticated enumeration.
- **Buying agent & USD cap**: Server-side routes (`/api/agent/research`, `/api/agent/purchase`) verify the caller's Firebase ID token (`maategypt17@gmail.com`), rank whitelisted suppliers strictly by shortest shipping time first, enforce a single purchase attempt per request against an editable daily USD cap (default `$200`), stop immediately when reached without queueing, and log every attempt.
- **Self-learning loop**: Real delivery outcomes (`purchase_outcomes`) update `supplier_rules` and append `before`/`after` records to `rule_changes` with one-click Undo in `/admin`.
- **Standard Node host compatibility**: Runs on any Node host via `next build` and `next start -p 3000` with zero Firebase App Hosting-only runtime dependencies.
