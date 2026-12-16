import { describe, expect, it } from 'vitest';
import {
  computeRemainingDailyCapUsd,
  evaluateCapAndAttempt,
  scoreSupplierFromOutcomes,
  selectBestSupplierCandidate,
} from '../lib/buying-agent';
import { extractPhoneLast4, rankDemandRequests } from '../lib/store-service';
import type {
  AgentCandidate,
  DemandRequest,
  PurchaseOutcome,
  SupplierRule,
} from '../types/maat';

describe('Buying Agent Guardrails, Shortest-Shipping & Self-Learning', () => {
  it('enforces the hard daily USD cap and refuses queueing once exceeded', () => {
    const capState = computeRemainingDailyCapUsd(200, [
      { totalUsd: 160, status: 'completed' },
      { totalUsd: 40, status: 'rejected_cap' },
    ]);
    expect(capState.spentTodayUsd).toBe(160);
    expect(capState.remainingUsd).toBe(40);
    expect(capState.capReached).toBe(false);

    const overCap = evaluateCapAndAttempt({
      totalUsd: 50,
      dailyCapUsd: 200,
      spendsToday: [{ totalUsd: 160, status: 'completed' }],
    });
    expect(overCap.allowed).toBe(false);
    if (!overCap.allowed) {
      expect(overCap.reason).toBe('DAILY_CAP_REACHED');
    }
  });

  it('selects shortest estimated shipping time first over unit price', () => {
    const candidates: AgentCandidate[] = [
      {
        supplierId: 'cheap-slow',
        supplierName: 'Slow Depot',
        country: 'CN',
        productTitle: 'Vessel',
        unitCostUsd: 10,
        shipCostUsd: 5,
        totalCostUsd: 15,
        estimatedShippingDays: 9,
        source: 'whitelisted_catalog',
        notes: 'Cheap',
      },
      {
        supplierId: 'cairo-fast',
        supplierName: 'Cairo Studio',
        country: 'EG',
        productTitle: 'Vessel',
        unitCostUsd: 30,
        shipCostUsd: 5,
        totalCostUsd: 35,
        estimatedShippingDays: 2,
        source: 'whitelisted_catalog',
        notes: 'Fast local',
      },
    ];
    const picked = selectBestSupplierCandidate(candidates, []);
    expect(picked?.supplierId).toBe('cairo-fast');
  });

  it('skips suppliers blocked by self-learning rules', () => {
    const candidates: AgentCandidate[] = [
      {
        supplierId: 'bad-fast',
        supplierName: 'Blocked Fast',
        country: 'EG',
        productTitle: 'Vessel',
        unitCostUsd: 20,
        shipCostUsd: 3,
        totalCostUsd: 23,
        estimatedShippingDays: 1,
        source: 'whitelisted_catalog',
        notes: 'Fast',
      },
      {
        supplierId: 'trusted',
        supplierName: 'Trusted Atelier',
        country: 'EG',
        productTitle: 'Vessel',
        unitCostUsd: 28,
        shipCostUsd: 4,
        totalCostUsd: 32,
        estimatedShippingDays: 3,
        source: 'whitelisted_catalog',
        notes: 'Trusted',
      },
    ];
    const rules: SupplierRule[] = [
      {
        supplierId: 'bad-fast',
        supplierName: 'Blocked Fast',
        score: 25,
        priorityWeight: -10,
        blocked: true,
        reason: 'Repeated non-delivery',
        updatedAt: '2026-12-16T00:00:00Z',
      },
    ];
    const picked = selectBestSupplierCandidate(candidates, rules);
    expect(picked?.supplierId).toBe('trusted');
  });

  it('adjusts supplier score and auto-blocks after repeated poor delivery outcomes', () => {
    const outcomes: PurchaseOutcome[] = [
      {
        id: 'o1',
        at: '2026-12-14T10:00:00Z',
        spendId: 's1',
        supplierId: 'sup-x',
        supplierName: 'Supplier X',
        itemTitle: 'Bowl',
        arrived: false,
        promisedDays: 3,
        actualDays: 12,
        qualityAcceptable: false,
        customerComplained: true,
        notes: 'Lost in transit',
        actorEmail: 'maategypt17@gmail.com',
      },
      {
        id: 'o2',
        at: '2026-12-15T10:00:00Z',
        spendId: 's2',
        supplierId: 'sup-x',
        supplierName: 'Supplier X',
        itemTitle: 'Bowl',
        arrived: true,
        promisedDays: 3,
        actualDays: 8,
        qualityAcceptable: false,
        customerComplained: true,
        notes: 'Chipped rim',
        actorEmail: 'maategypt17@gmail.com',
      },
    ];

    const res = scoreSupplierFromOutcomes({
      supplierId: 'sup-x',
      supplierName: 'Supplier X',
      outcomes,
      previousRule: null,
    });
    expect(res.changed).toBe(true);
    expect(res.nextRule.blocked).toBe(true);
    expect(res.nextRule.score).toBeLessThan(50);
  });

  it('ranks grouped demand requests descending by frequency and extracts phone last 4 digits', () => {
    expect(extractPhoneLast4('+20 100-555-8932')).toBe('8932');

    const sample: DemandRequest[] = [
      {
        id: 'd1',
        title: 'Alabaster Lamp',
        category: 'Lighting',
        notes: 'Matte',
        destinationCountry: 'EG_CAIRO',
        budgetEgp: 3000,
        contact: '01000000001',
        locale: 'en',
        status: 'open',
        createdAt: '2026-12-15T10:00:00Z',
      },
      {
        id: 'd2',
        title: 'Linen Throw',
        category: 'Textiles',
        notes: 'Sand',
        destinationCountry: 'EG_CAIRO',
        budgetEgp: 1800,
        contact: '01000000002',
        locale: 'en',
        status: 'open',
        createdAt: '2026-12-16T08:00:00Z',
      },
      {
        id: 'd3',
        title: 'Alabaster Lamp!',
        category: 'Lighting',
        notes: 'Warm bulb',
        destinationCountry: 'AE',
        budgetEgp: 3200,
        contact: '01000000003',
        locale: 'en',
        status: 'open',
        createdAt: '2026-12-16T09:00:00Z',
      },
    ];

    const ranked = rankDemandRequests(sample);
    expect(ranked[0].count).toBe(2);
    expect(ranked[0].title).toContain('Alabaster');
  });
});
