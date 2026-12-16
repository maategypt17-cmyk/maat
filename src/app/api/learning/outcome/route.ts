import { NextResponse } from 'next/server';
import {
  firestoreGetDoc,
  firestoreListCollection,
  firestoreSetDoc,
  verifyAdminRequest,
} from '@/lib/server-firebase';
import { scoreSupplierFromOutcomes } from '@/lib/buying-agent';
import type {
  PurchaseOutcome,
  RuleChange,
  Supplier,
  SupplierRule,
} from '@/types/maat';

export const dynamic = 'force-dynamic';

interface OutcomeBody {
  spendId?: string;
  supplierId?: string;
  supplierName?: string;
  itemTitle?: string;
  arrived?: boolean;
  promisedDays?: number;
  actualDays?: number;
  qualityAcceptable?: boolean;
  customerComplained?: boolean;
  notes?: string;
}

export async function POST(request: Request) {
  const admin = await verifyAdminRequest(request);
  if (!admin) {
    return NextResponse.json(
      { error: 'Unauthorized: verified admin session required.' },
      { status: 401 },
    );
  }

  let body: OutcomeBody = {};
  try {
    body = (await request.json()) as OutcomeBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const supplierId = String(body.supplierId ?? '').trim();
  const itemTitle = String(body.itemTitle ?? '').trim();
  if (!supplierId || !itemTitle) {
    return NextResponse.json(
      { error: 'supplierId and itemTitle are required.' },
      { status: 400 },
    );
  }

  const nowIso = new Date().toISOString();
  const outcomeId = `OUT-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

  try {
    const [supplierDoc, existingOutcomes, previousRule] = await Promise.all([
      firestoreGetDoc<Supplier>('suppliers', supplierId, admin.idToken),
      firestoreListCollection<PurchaseOutcome>('purchase_outcomes', admin.idToken),
      firestoreGetDoc<SupplierRule>('supplier_rules', supplierId, admin.idToken),
    ]);

    const supplierName =
      supplierDoc?.name || body.supplierName?.trim() || supplierId;

    const outcomeRecord: Omit<PurchaseOutcome, 'id'> = {
      at: nowIso,
      spendId: String(body.spendId ?? 'manual'),
      supplierId,
      supplierName,
      itemTitle,
      arrived: Boolean(body.arrived ?? true),
      promisedDays: Math.max(1, Number(body.promisedDays ?? 3)),
      actualDays: Math.max(0, Number(body.actualDays ?? 3)),
      qualityAcceptable: Boolean(body.qualityAcceptable ?? true),
      customerComplained: Boolean(body.customerComplained ?? false),
      notes: String(body.notes ?? '').trim(),
      actorEmail: admin.email,
    };

    await firestoreSetDoc(
      'purchase_outcomes',
      outcomeId,
      outcomeRecord,
      admin.idToken,
    );

    const allOutcomes: PurchaseOutcome[] = [
      ...existingOutcomes,
      { id: outcomeId, ...outcomeRecord },
    ];

    const evaluation = scoreSupplierFromOutcomes({
      supplierId,
      supplierName,
      outcomes: allOutcomes,
      previousRule,
      nowIso,
    });

    let ruleChange: RuleChange | null = null;
    if (evaluation.changed) {
      await firestoreSetDoc(
        'supplier_rules',
        supplierId,
        evaluation.nextRule as unknown as Record<string, unknown>,
        admin.idToken,
      );
      const changeId = `CHG-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const changePayload: Omit<RuleChange, 'id'> = {
        at: nowIso,
        supplierId,
        supplierName,
        ruleSummary: evaluation.summary,
        before: previousRule,
        after: evaluation.nextRule,
        reverted: false,
        actorEmail: admin.email,
      };
      await firestoreSetDoc(
        'rule_changes',
        changeId,
        changePayload as unknown as Record<string, unknown>,
        admin.idToken,
      );
      ruleChange = { id: changeId, ...changePayload };
    }

    return NextResponse.json({
      outcome: { id: outcomeId, ...outcomeRecord },
      nextRule: evaluation.nextRule,
      ruleChange,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to record purchase outcome.',
      },
      { status: 500 },
    );
  }
}
