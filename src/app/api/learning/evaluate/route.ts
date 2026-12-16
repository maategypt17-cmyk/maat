import { NextResponse } from 'next/server';
import {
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

export async function POST(request: Request) {
  const admin = await verifyAdminRequest(request);
  if (!admin) {
    return NextResponse.json(
      { error: 'Unauthorized: verified admin session required.' },
      { status: 401 },
    );
  }

  try {
    const [suppliers, outcomes, existingRules] = await Promise.all([
      firestoreListCollection<Supplier>('suppliers', admin.idToken),
      firestoreListCollection<PurchaseOutcome>('purchase_outcomes', admin.idToken),
      firestoreListCollection<SupplierRule>('supplier_rules', admin.idToken),
    ]);

    const ruleMap = new Map(existingRules.map((r) => [r.supplierId, r]));
    const nowIso = new Date().toISOString();
    const changes: RuleChange[] = [];

    for (const sup of suppliers) {
      const previousRule = ruleMap.get(sup.id) ?? null;
      const evaluation = scoreSupplierFromOutcomes({
        supplierId: sup.id,
        supplierName: sup.name,
        outcomes,
        previousRule,
        nowIso,
      });
      if (evaluation.changed) {
        await firestoreSetDoc(
          'supplier_rules',
          sup.id,
          evaluation.nextRule as unknown as Record<string, unknown>,
          admin.idToken,
        );
        const changeId = `CHG-${Date.now()}-${sup.id.slice(0, 12)}-${Math.floor(100 + Math.random() * 900)}`;
        const changePayload: Omit<RuleChange, 'id'> = {
          at: nowIso,
          supplierId: sup.id,
          supplierName: sup.name,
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
        changes.push({ id: changeId, ...changePayload });
      }
    }

    return NextResponse.json({
      evaluatedSuppliers: suppliers.length,
      changesLogged: changes.length,
      changes,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to evaluate supplier rules.',
      },
      { status: 500 },
    );
  }
}
