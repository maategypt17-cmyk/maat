import type {
  AgentCandidate,
  AgentSpend,
  PurchaseOutcome,
  SupplierRule,
} from '@/types/maat';

export const DEFAULT_DAILY_CAP_USD = 200;

export function getCairoDayKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function computeRemainingDailyCapUsd(
  dailyCapUsd: number,
  spendsToday: Pick<AgentSpend, 'totalUsd' | 'status'>[],
): {
  dailyCapUsd: number;
  spentTodayUsd: number;
  remainingUsd: number;
  capReached: boolean;
} {
  const cap = Math.max(0, Number(dailyCapUsd) || 0);
  const spent = spendsToday
    .filter((s) => s.status === 'completed')
    .reduce((sum, s) => sum + (Number(s.totalUsd) || 0), 0);
  const spentRounded = Math.round(spent * 100) / 100;
  const remaining = Math.max(0, Math.round((cap - spentRounded) * 100) / 100);
  return {
    dailyCapUsd: cap,
    spentTodayUsd: spentRounded,
    remainingUsd: remaining,
    capReached: remaining <= 0 || cap <= 0,
  };
}

export function evaluateCapAndAttempt(params: {
  totalUsd: number;
  dailyCapUsd: number;
  spendsToday: Pick<AgentSpend, 'totalUsd' | 'status'>[];
}):
  | { allowed: true; remainingAfterUsd: number; spentTodayUsd: number }
  | { allowed: false; reason: 'INVALID_AMOUNT' | 'DAILY_CAP_REACHED'; remainingUsd: number; spentTodayUsd: number } {
  const amount = Number(params.totalUsd);
  const capState = computeRemainingDailyCapUsd(
    params.dailyCapUsd,
    params.spendsToday,
  );
  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      allowed: false,
      reason: 'INVALID_AMOUNT',
      remainingUsd: capState.remainingUsd,
      spentTodayUsd: capState.spentTodayUsd,
    };
  }
  if (capState.capReached || capState.spentTodayUsd + amount > capState.dailyCapUsd) {
    return {
      allowed: false,
      reason: 'DAILY_CAP_REACHED',
      remainingUsd: capState.remainingUsd,
      spentTodayUsd: capState.spentTodayUsd,
    };
  }
  return {
    allowed: true,
    remainingAfterUsd: Math.round((capState.remainingUsd - amount) * 100) / 100,
    spentTodayUsd: capState.spentTodayUsd,
  };
}

/**
 * Ranks supplier candidates using real delivery outcome rules and ALWAYS picks
 * the shortest estimated shipping time to the destination first (never unit price alone).
 */
export function selectBestSupplierCandidate(
  candidates: AgentCandidate[],
  supplierRules: SupplierRule[] = [],
): AgentCandidate | null {
  const ruleBySupplier = new Map(
    supplierRules.map((r) => [r.supplierId, r]),
  );

  const eligible = candidates.filter((c) => {
    const rule = ruleBySupplier.get(c.supplierId);
    return !rule?.blocked;
  });

  if (eligible.length === 0) return null;

  const sorted = [...eligible].sort((a, b) => {
    // 1) Primary criterion: shortest shipping time to destination
    if (a.estimatedShippingDays !== b.estimatedShippingDays) {
      return a.estimatedShippingDays - b.estimatedShippingDays;
    }
    // 2) Secondary criterion: learned supplier outcome score & priority weight
    const scoreA = ruleBySupplier.get(a.supplierId)?.score ?? 75;
    const scoreB = ruleBySupplier.get(b.supplierId)?.score ?? 75;
    if (scoreA !== scoreB) {
      return scoreB - scoreA;
    }
    // 3) Tertiary tie-breaker only: total landed cost
    return a.totalCostUsd - b.totalCostUsd;
  });

  return sorted[0] ?? null;
}

/**
 * Self-learning evaluator: adjusts supplier score & blocking status from real purchase outcomes.
 */
export function scoreSupplierFromOutcomes(params: {
  supplierId: string;
  supplierName: string;
  outcomes: PurchaseOutcome[];
  previousRule: SupplierRule | null;
  nowIso?: string;
}): { nextRule: SupplierRule; changed: boolean; summary: string } {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const mine = params.outcomes.filter((o) => o.supplierId === params.supplierId);
  if (mine.length === 0) {
    const baseline: SupplierRule = params.previousRule ?? {
      supplierId: params.supplierId,
      supplierName: params.supplierName,
      score: 75,
      priorityWeight: 0,
      blocked: false,
      reason: 'Baseline before real deliveries recorded.',
      updatedAt: nowIso,
    };
    return { nextRule: baseline, changed: false, summary: 'No outcomes yet' };
  }

  let score = 75;
  let failureCount = 0;
  let lateCount = 0;

  for (const out of mine) {
    if (!out.arrived || !out.qualityAcceptable || out.customerComplained) {
      failureCount += 1;
      score -= 22;
    } else {
      score += 8;
    }
    if (out.arrived && out.actualDays > out.promisedDays) {
      lateCount += 1;
      score -= Math.min(18, (out.actualDays - out.promisedDays) * 5);
    } else if (out.arrived && out.actualDays <= out.promisedDays) {
      score += 4;
    }
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const failureRate = failureCount / mine.length;
  const blocked = failureCount >= 2 && failureRate >= 0.4;
  const priorityWeight = Math.round((score - 75) / 5);

  const reason = blocked
    ? `Auto-paused: ${failureCount}/${mine.length} orders failed arrival/quality.`
    : lateCount > 0
      ? `Adjusted from ${mine.length} real deliveries (${lateCount} late, score ${score}/100).`
      : `Verified across ${mine.length} real deliveries on time with clean quality (${score}/100).`;

  const nextRule: SupplierRule = {
    supplierId: params.supplierId,
    supplierName: params.supplierName,
    score,
    priorityWeight,
    blocked,
    reason,
    updatedAt: nowIso,
  };

  const prev = params.previousRule;
  const changed =
    !prev ||
    prev.score !== nextRule.score ||
    prev.blocked !== nextRule.blocked ||
    prev.priorityWeight !== nextRule.priorityWeight;

  const summary = blocked
    ? `Blocked ${params.supplierName} (score ${score})`
    : prev
      ? `${params.supplierName} score ${prev.score} -> ${nextRule.score}`
      : `${params.supplierName} baseline -> ${nextRule.score}`;

  return { nextRule, changed, summary };
}
