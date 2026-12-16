# MAAT Firestore Collections & Indexes

Database ID: configured via `firebase-applet-config.json` (`firestoreDatabaseId`).

## Collections

1. **`products/{productId}`**
   - Public storefront catalog items (`status == "live"` readable by anyone; `draft`/`archived` and all writes restricted to allowlisted admin).
   - Fields: `slug`, `title: { ar, en }`, `description: { ar, en }`, `category`, `priceEgp`, `images[]`, `variants[]` (`id`, `labelAr`, `labelEn`, `size`, `color`, `stock`, `sku`), `deliveryMinDays`, `deliveryMaxDays`, `material: { ar, en }`, `dimensions: { ar, en }`, `boxContents: { ar, en }`, `reviews[]`, `offerId`, `featuredRank`, `status` (`draft | live | archived`), `createdAt`, `updatedAt`.

2. **`orders/{orderId}`** (PII Protected)
   - Full customer order document written atomically at checkout with `idempotencyKey` as document ID to guarantee zero duplicate orders on double submit.
   - Readable/updatable strictly by allowlisted admin (`isAdmin()`).
   - Fields: `orderNumber` (`MAAT-YYYYMMDD-XXXX`), `createdAt`, `locale` (`ar | en`), `currency` (`EGP`), `displayCurrency`, `displayTotal`, `destinationCountry`, `items[]`, `subtotal`, `shipping`, `codFee`, `total`, `paymentMethod` (`cod | card`), `paymentStatus`, `customer: { name, phone, address, city, governorate }`, `promisedDeliveryDate`, `status` (`placed | sourcing | ordered | shipped | delivered | rto | cancelled | refunded | disputed`), `idempotencyKey`, `supplierOrderIds[]`, `tracking: { carrier, number, url }`, `costSnapshot: { unitCostUsd, shipCostUsd, gatewayFeeEgp, codFeeEgp }`.

3. **`orders/{orderId}/events/{eventId}`**
   - Append-only state transition history (`at`, `from`, `to`, `actor`, `note`).

4. **`order_tracking/{orderNumber}`** (Public-Safe Tracking Projection)
   - Contains **zero PII**. Allows single-document `get` by exact `orderNumber` so customers can check live status on `/tracking` without exposing customer addresses or allowing collection enumeration (`allow list` is admin-only).
   - Fields: `orderNumber`, `orderId`, `status`, `paymentStatus`, `paymentMethod`, `promisedDeliveryDate`, `destinationCountry`, `carrier`, `trackingNumber`, `trackingUrl`, `createdAt`, `updatedAt`, `events[]`.

5. **`demands/{demandId}`**
   - Customer sourcing requests submitted on `/demand` when an object is not stocked yet.
   - Public `create` with strict validation (`status == "open"`); read/update/delete restricted to allowlisted admin.

6. **`offers/{offerId}`**, **`suppliers/{supplierId}`**, **`settings/guardrails`**, **`supplier_orders/{id}`**, **`tracking_events/{id}`**, **`ledger_entries/{id}`**, **`escalations/{id}`**, **`audit_log/{id}`**
   - Admin and fulfillment engine collections (`isAdmin()` only in starter-tier client rules).

## Composite Indexes (`firestore.indexes.json`)

- `products`: `(status ASC, category ASC, createdAt DESC)` for category filtering on `/collection`.
- `products`: `(status ASC, featuredRank ASC)` for ordered curated homepage showcase.
- `orders`: `(status ASC, createdAt DESC)` for `/admin` order queue filtering.
- `demands`: `(status ASC, createdAt DESC)` for `/admin` sourcing request queue.
