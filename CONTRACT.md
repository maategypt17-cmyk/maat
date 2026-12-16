# MAAT Shared Data Contract

This document defines the exact Firestore schema shared between the MAAT storefront and the separate fulfillment engine service. All field names and status transitions must remain verbatim.

```text
settings/guardrails: { dailyCapUsd: 200, perOrderCapUsd: 50, autoRefundMaxEgp: 1000, marginFloorPct: 35, adTestDailyUsd: 50, killWindowDays: [3,5], scaleStepPct: [15,20], mode: "dry_run" | "supervised" | "autonomous", halt: false, updatedAt }
suppliers/{id}: { name, country, phone, whitelisted, leadTimeDays, returnWindowDays, paymentTerms, createdAt }
offers/{id}: { title, category, supplierId, unitCostUsd, shipCostUsd, targetPriceEgp, status: candidate | testing | live | killed, evidence: [{ source, url, note }] }
products/{id}: { slug, title: {ar,en}, description: {ar,en}, priceEgp, images: [], variants: [], deliveryMinDays, deliveryMaxDays, offerId, status: draft | live | archived }
orders/{id}: { createdAt, locale, currency, items: [{ productId, variantId, qty, unitPrice }], subtotal, shipping, codFee, total, paymentMethod: cod | card, paymentStatus, customer: { name, phone, address, city, governorate }, promisedDeliveryDate, status, idempotencyKey, supplierOrderIds: [], tracking: { carrier, number, url }, costSnapshot: { unitCostUsd, shipCostUsd, gatewayFeeEgp, codFeeEgp } }
orders/{id}/events/{eventId}: { at, from, to, actor, note }
supplier_orders/{id}: { orderId, supplierId, placedAt, costUsd, status, trackingNumber }
tracking_events/{id}: { orderId, carrier, status, at, raw }
ledger_entries/{id}: { at, kind: ad | supplier | refund | courier | gateway | other, direction: out | in, amount, currency, usdEquivalent, orderId?, offerId?, campaignId?, actor: system | human, approvalId?, note }
escalations/{id}: { createdAt, reason, subject: { type, id }, detail, status: open | approved | rejected, decidedBy, decidedAt }
audit_log/{id}: { at, actor, action, subject, before, after }
Order status: placed -> sourcing -> ordered -> shipped -> delivered, plus rto | cancelled | refunded | disputed.
```
