# MAAT Firestore Security Specification

## Data Invariants

1. **Zero Client Access**: All Firestore reads and writes are performed exclusively on the server via `firebase-admin`. Direct client SDK access to every collection and subcollection MUST be denied (`allow read, write: if false;`), even for authenticated users.
2. **PII & Cost Isolation**: `orders/{id}` contains customer PII (`name`, `phone`, `address`) and internal economics (`costSnapshot`). No client read/list/write is ever permitted.
3. **Catalog Integrity**: `products/{id}` may only be created or updated through authenticated `/admin` API routes (enforcing `deliveryMinDays` / `deliveryMaxDays` for live products) via `firebase-admin`.
4. **Idempotency & Payment Authority**: `orders/{id}` writes occur inside a server transaction keyed by `idempotencyKey`. `paymentStatus` transitions to `"paid"` only in the verified Paymob webhook route.

## Dirty Dozen Adversarial Payloads (Client SDK)

Every one of the following client-side Firestore operations MUST return `PERMISSION_DENIED`:

1. Unauthenticated `get` on `/orders/order-1`
2. Unauthenticated `list` on `/orders`
3. Authenticated non-admin `get` on `/orders/order-1`
4. Authenticated admin email `list` on `/orders` via client SDK
5. Unauthenticated `create` on `/orders/order-1` with forged `paymentStatus: "paid"`
6. Unauthenticated `get` on `/products/prod-1`
7. Unauthenticated `list` on `/products`
8. Authenticated `create` on `/products/prod-1` via client SDK
9. Unauthenticated `read` on `/settings/guardrails`
10. Authenticated `update` on `/settings/guardrails` setting `halt: true`
11. Unauthenticated `create` on `/orders/order-1/events/evt-1`
12. Unauthenticated `read` or `write` on `/ledger_entries/le-1`, `/suppliers/sup-1`, `/offers/off-1`, `/audit_log/log-1`, `/escalations/esc-1`, `/tracking_events/trk-1`, `/supplier_orders/so-1`
