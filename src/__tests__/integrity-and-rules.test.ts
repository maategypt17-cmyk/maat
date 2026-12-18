import { describe, it, expect } from 'vitest';
import {
  computeAuthoritativeOrderAmounts,
  resolvePaymentStatusKey,
  isValidOrderNumberFormat,
  isValidTrackingTokenFormat,
  MAX_CHECKOUT_LINE_ITEMS,
  CheckoutIntegrityError,
} from '@/lib/order-integrity';
import { verifyPaymobHmac } from '@/lib/paymob';
import { checkSlidingWindowRateLimit, resetRateLimiterForTests } from '@/lib/rate-limit';

describe('Order Integrity & Stock Decrement', () => {
  it('computes authoritative prices and validates order amounts', () => {
    const res = computeAuthoritativeOrderAmounts({
      items: [{ productId: 'prod-1', variantId: 'v1', qty: 2, unitPriceEgp: 1800 }],
      destinationCountry: 'EG_CAIRO',
      shippingMethod: 'standard',
      paymentMethod: 'cod',
      freeShippingThresholdEgp: 3500,
      codFeeOverrideEgp: 35,
    });

    // 2 * 1800 = 3600 (>= 3500 threshold -> standard EG shipping is free) + 35 COD fee
    expect(res.subtotal).toBe(3600);
    expect(res.shipping).toBe(0);
    expect(res.codFee).toBe(35);
    expect(res.total).toBe(3635);
  });

  it('rejects COD outside Egypt and enforces MAX_CHECKOUT_LINE_ITEMS', () => {
    expect(() =>
      computeAuthoritativeOrderAmounts({
        items: [{ productId: 'prod-1', variantId: 'v1', qty: 1, unitPriceEgp: 1800 }],
        destinationCountry: 'AE',
        shippingMethod: 'standard',
        paymentMethod: 'cod',
        freeShippingThresholdEgp: 3500,
        codFeeOverrideEgp: 35,
      }),
    ).toThrowError(CheckoutIntegrityError);

    const tooManyLines = Array.from(
      { length: MAX_CHECKOUT_LINE_ITEMS + 1 },
      () => ({ productId: 'prod-1', variantId: 'v1', qty: 1, unitPriceEgp: 100 }),
    );
    expect(() =>
      computeAuthoritativeOrderAmounts({
        items: tooManyLines,
        destinationCountry: 'EG_CAIRO',
        shippingMethod: 'standard',
        paymentMethod: 'card',
        freeShippingThresholdEgp: 3500,
        codFeeOverrideEgp: 35,
      }),
    ).toThrowError(CheckoutIntegrityError);
  });

  it('resolves distinct payment display keys and validates crypto order numbers', () => {
    expect(resolvePaymentStatusKey('card', 'paid')).toBe('card_paid');
    expect(resolvePaymentStatusKey('card', 'failed')).toBe('card_failed');
    expect(resolvePaymentStatusKey('cod', 'pending')).toBe('cod_pending');
    expect(resolvePaymentStatusKey('instapay', 'pending')).toBe('instapay_pending');

    expect(isValidOrderNumberFormat('MAAT-20261218-A7K9P2M4Q8')).toBe(true);
    expect(isValidOrderNumberFormat('BAD-FORMAT')).toBe(false);

    expect(isValidTrackingTokenFormat('a1b2c3d4e5f6g7h8i9j0k1l2')).toBe(true);
    expect(isValidTrackingTokenFormat('short')).toBe(false);
  });

  it('verifies Paymob HMAC and rate limiter sliding window', () => {
    // Without secret or invalid hmac, verification returns false
    expect(verifyPaymobHmac({}, 'a'.repeat(128), '')).toBe(false);

    resetRateLimiterForTests();
    const clientIp = '127.0.0.1';
    for (let i = 0; i < 6; i++) {
      expect(checkSlidingWindowRateLimit('demands', clientIp, Date.now()).allowed).toBe(true);
    }
    const blocked = checkSlidingWindowRateLimit('demands', clientIp, Date.now());
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});
