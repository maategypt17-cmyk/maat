import { describe, expect, it } from 'vitest';
import {
  addCairoWorkingDays,
  calculateCodFeeEgp,
  calculatePromisedDeliveryDate,
  calculateShippingEgp,
  formatArrivalDate,
  isOrderDelayed,
} from '../lib/delivery';
import { formatMoney } from '../lib/currency';

describe('Cairo working-day delivery engine', () => {
  it('skips Friday and Saturday in Africa/Cairo working days', () => {
    // 2026-12-17 is Thursday; adding 1 working day must skip Fri(18) & Sat(19) and land on Sun(20)
    const thursday = new Date('2026-12-17T10:00:00Z');
    const next = addCairoWorkingDays(thursday, 1);
    expect(next.toISOString().slice(0, 10)).toBe('2026-12-20');
  });

  it('changes promised delivery date when product delivery window changes', () => {
    const base = new Date('2026-12-16T10:00:00Z');
    const shortWindow = calculatePromisedDeliveryDate(2, 3, 'EG_CAIRO', base);
    const longWindow = calculatePromisedDeliveryDate(6, 8, 'EG_CAIRO', base);
    expect(longWindow.getTime()).toBeGreaterThan(shortWindow.getTime());
  });

  it('adds transit days for international destinations', () => {
    const base = new Date('2026-12-16T10:00:00Z');
    const cairo = calculatePromisedDeliveryDate(2, 3, 'EG_CAIRO', base);
    const saudi = calculatePromisedDeliveryDate(2, 3, 'SA', base);
    expect(saudi.getTime()).toBeGreaterThan(cairo.getTime());
  });

  it('computes shipping and COD fees accurately', () => {
    expect(calculateShippingEgp('EG_CAIRO')).toBe(75);
    expect(calculateShippingEgp('EG_OTHER')).toBe(110);
    expect(calculateCodFeeEgp('EG_CAIRO', 'cod')).toBe(35);
    expect(calculateCodFeeEgp('EG_CAIRO', 'card')).toBe(0);
    expect(calculateCodFeeEgp('SA', 'cod')).toBe(0);
  });

  it('detects late parcels when past promised date and not terminal', () => {
    const past = '2026-12-01T10:00:00.000Z';
    const now = new Date('2026-12-16T10:00:00Z');
    expect(isOrderDelayed(past, 'shipped', now)).toBe(true);
    expect(isOrderDelayed(past, 'delivered', now)).toBe(false);
  });

  it('formats Arabic and English dates and currency with Latin digits', () => {
    const d = new Date('2026-12-24T10:00:00Z');
    const arDate = formatArrivalDate(d, 'ar');
    const arMoney = formatMoney(2400, 'EGP', 'ar');
    expect(arDate).toMatch(/[0-9]/);
    expect(arMoney).toMatch(/[0-9]/);
  });
});
