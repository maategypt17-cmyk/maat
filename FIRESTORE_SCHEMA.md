# MAAT Firestore Collections & Indexes

Database ID: configured via `firebase-applet-config.json` (`firestoreDatabaseId`).

## Collections

1. **`products/{productId}`**
   - Public storefront catalog items (`status == "live"` readable by anyone; `draft`/`archived` and all writes restricted to allowlisted admin `maategypt17@gmail.com`).
   - Fields: `slug`, `title: { ar, en }`, `description: { ar, en }`, `category`, `priceEgp`, `images[]`, `variants[]` (`id`, `labelAr`, `labelEn`, `size`, `color`, `stock`, `sku`), `deliveryMinDays`, `deliveryMaxDays`, `material: { ar, en }`, `dimensions: { ar, en }`, `boxContents: { ar, en }`, `reviews[]`, `offerId`, `featuredRank`, `status` (`draft | live | archived`), `createdAt`, `updatedAt`.

2. **`orders/{orderId}`** (PII Protected)
   - Full customer order document written atomically at checkout with `idempotencyKey` as document ID to guarantee zero duplicate orders on double submit.
   - Readable/updatable strictly by allowlisted admin (`isAdmin()`).
   - Fields: `orderNumber` (`MAAT-YYYYMMDD-XXXX`), `createdAt`, `locale` (`ar | en`), `currency` (`EGP`), `displayCurrency`, `displayTotal`, `destinationCountry`, `shippingMethod` (`standard | express`), `phoneLast4`, `items[]`, `subtotal`, `shipping`, `codFee`, `total`, `paymentMethod` (`cod | card`), `paymentStatus`, `customer: { name, phone, address, city, governorate }`, `promisedDeliveryDate`, `status` (`placed | sourcing | ordered | shipped | delivered | rto | cancelled | refunded | disputed`), `idempotencyKey`, `supplierOrderIds[]`, `tracking: { carrier, number, url }`, `costSnapshot: { unitCostUsd, shipCostUsd, gatewayFeeEgp, codFeeEgp }`.

3. **`orders/{orderId}/events/{eventId}`**
   - Append-only state transition history (`at`, `from`, `to`, `actor`, `note`).

4. **`order_tracking/{orderNumber}_{phoneLast4}`** (Private Non-PII Lookup Projection)
   - Contains **zero PII** and requires both the `orderNumber` and the customer's 4-digit phone suffix (`{orderNumber}_{phoneLast4}`) for single-document `get`. Collection `list` is disabled for non-admins (`allow list: if isAdmin()`).
   - Fields: `orderNumber`, `orderId`, `status`, `paymentStatus`, `paymentMethod`, `promisedDeliveryDate`, `destinationCountry`, `shippingMethod`, `carrier`, `trackingNumber`, `trackingUrl`, `createdAt`, `updatedAt`, `events[]`.

5. **`demands/{demandId}`**
   - Customer sourcing requests submitted on `/demand` when an object is not stocked yet, carrying `normalizedKey` so `/admin` ranks identical demand requests by customer count.
   - Public `create` with strict validation (`status == "open"`); read/update/delete restricted to allowlisted admin.

6. **`agent_spends/{spendId}`** (Admin / Buying Agent)
   - Every buying agent attempt in USD (`at`, `dayKey`, `itemTitle`, `demandId`, `orderNumber`, `supplierId`, `supplierName`, `unitCostUsd`, `shipCostUsd`, `totalUsd`, `estimatedShippingDays`, `destinationCountry`, `reason`, `status: completed | rejected_cap | failed`, `actorEmail`).

7. **`purchase_outcomes/{outcomeId}`**, **`supplier_rules/{supplierId}`**, **`rule_changes/{changeId}`** (Self-Learning Loop)
   - Real delivery outcomes (`arrived`, `promisedDays`, `actualDays`, `qualityAcceptable`, `customerComplained`), derived supplier reliability scores/blocking flags, and auditable `before`/`after` snapshots supporting one-click Undo.

8. **`offers/{offerId}`**, **`suppliers/{supplierId}`**, **`settings/guardrails`**, **`supplier_orders/{id}`**, **`tracking_events/{id}`**, **`ledger_entries/{id}`**, **`escalations/{id}`**, **`audit_log/{id}`**
   - Strictly admin-only (`isAdmin()`).

## Composite Indexes (`firestore.indexes.json`)

- `products`: `(status ASC, category ASC, createdAt DESC)`
- `products`: `(status ASC, featuredRank ASC)`
- `orders`: `(status ASC, createdAt DESC)`
- `demands`: `(status ASC, createdAt DESC)`
- `agent_spends`: `(dayKey ASC, at DESC)`
- `purchase_outcomes`: `(supplierId ASC, at DESC)`
