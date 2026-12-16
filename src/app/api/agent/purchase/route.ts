import { NextResponse } from 'next/server';
import {
  firestoreGetDoc,
  firestoreListCollection,
  firestoreSetDoc,
  verifyAdminRequest,
} from '@/lib/server-firebase';
import {
  DEFAULT_DAILY_CAP_USD,
  evaluateCapAndAttempt,
  getCairoDayKey,
} from '@/lib/buying-agent';
import type {
  AgentSpend,
  DestinationCountry,
  GuardrailsSettings,
  Supplier,
} from '@/types/maat';

export const dynamic = 'force-dynamic';

interface PurchaseRequestBody {
  itemTitle?: string;
  demandId?: string;
  orderNumber?: string;
  supplierId?: string;
  supplierName?: string;
  unitCostUsd?: number;
  shipCostUsd?: number;
  estimatedShippingDays?: number;
  destinationCountry?: DestinationCountry;
  reason?: string;
}

export async function POST(request: Request) {
  const admin = await verifyAdminRequest(request);
  if (!admin) {
    return NextResponse.json(
      { error: 'Unauthorized: verified admin session required.' },
      { status: 401 },
    );
  }

  let body: PurchaseRequestBody = {};
  try {
    body = (await request.json()) as PurchaseRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const itemTitle = String(body.itemTitle ?? '').trim();
  const supplierId = String(body.supplierId ?? '').trim();
  const unitCostUsd = Number(body.unitCostUsd ?? 0);
  const shipCostUsd = Number(body.shipCostUsd ?? 0);
  const totalUsd = Math.round((unitCostUsd + shipCostUsd) * 100) / 100;
  const estimatedShippingDays = Math.max(
    1,
    Math.round(Number(body.estimatedShippingDays ?? 3)),
  );
  const destinationCountry: DestinationCountry =
    body.destinationCountry ?? 'EG_CAIRO';

  if (!itemTitle || !supplierId || totalUsd <= 0) {
    return NextResponse.json(
      { error: 'itemTitle, supplierId, and positive USD cost are required.' },
      { status: 400 },
    );
  }

  try {
    const [guardrails, supplierDoc, allSpends] = await Promise.all([
      firestoreGetDoc<GuardrailsSettings>(
        'settings',
        'guardrails',
        admin.idToken,
      ),
      firestoreGetDoc<Supplier>('suppliers', supplierId, admin.idToken),
      firestoreListCollection<AgentSpend>('agent_spends', admin.idToken),
    ]);

    if (guardrails?.halt) {
      return NextResponse.json(
        { error: 'Buying agent is halted in guardrails settings.' },
        { status: 409 },
      );
    }

    if (!supplierDoc || !supplierDoc.whitelisted) {
      return NextResponse.json(
        { error: 'Selected supplier is missing or not whitelisted.' },
        { status: 400 },
      );
    }

    const dailyCapUsd =
      typeof guardrails?.dailyCapUsd === 'number'
        ? guardrails.dailyCapUsd
        : DEFAULT_DAILY_CAP_USD;
    const dayKey = getCairoDayKey();
    const spendsToday = allSpends.filter((s) => s.dayKey === dayKey);

    const decision = evaluateCapAndAttempt({
      totalUsd,
      dailyCapUsd,
      spendsToday,
    });

    const spendId = `SPEND-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const supplierName = supplierDoc.name || body.supplierName || supplierId;
    const nowIso = new Date().toISOString();

    if (!decision.allowed) {
      // Single-attempt enforcement: log stop and DO NOT queue anything
      const rejectedRecord: Omit<AgentSpend, 'id'> = {
        at: nowIso,
        dayKey,
        itemTitle,
        demandId: body.demandId || undefined,
        orderNumber: body.orderNumber || undefined,
        supplierId,
        supplierName,
        unitCostUsd,
        shipCostUsd,
        totalUsd,
        estimatedShippingDays,
        destinationCountry,
        reason: `Stopped at hard daily cap ($${dailyCapUsd}/day). Spent today: $${decision.spentTodayUsd}. No order queued.`,
        status: 'rejected_cap',
        actorEmail: admin.email,
      };
      await firestoreSetDoc('agent_spends', spendId, rejectedRecord, admin.idToken);
      return NextResponse.json(
        {
          error: rejectedRecord.reason,
          code: decision.reason,
          spend: { id: spendId, ...rejectedRecord },
          dailyCapUsd,
          spentTodayUsd: decision.spentTodayUsd,
          remainingUsd: decision.remainingUsd,
        },
        { status: 409 },
      );
    }

    const completedRecord: Omit<AgentSpend, 'id'> = {
      at: nowIso,
      dayKey,
      itemTitle,
      demandId: body.demandId || undefined,
      orderNumber: body.orderNumber || undefined,
      supplierId,
      supplierName,
      unitCostUsd,
      shipCostUsd,
      totalUsd,
      estimatedShippingDays,
      destinationCountry,
      reason:
        body.reason?.trim() ||
        `Shortest shipping time (${estimatedShippingDays}d) to ${destinationCountry}`,
      status: 'completed',
      actorEmail: admin.email,
    };

    await firestoreSetDoc('agent_spends', spendId, completedRecord, admin.idToken);

    return NextResponse.json({
      spend: { id: spendId, ...completedRecord },
      dailyCapUsd,
      spentTodayUsd: Math.round((decision.spentTodayUsd + totalUsd) * 100) / 100,
      remainingUsd: decision.remainingAfterUsd,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to execute buying agent spend.',
      },
      { status: 500 },
    );
  }
}
