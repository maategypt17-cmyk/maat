import { NextResponse } from 'next/server';
import {
  firestoreGetDoc,
  firestoreSetDoc,
  verifyAdminRequest,
} from '@/lib/server-firebase';
import type { RuleChange, SupplierRule } from '@/types/maat';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const admin = await verifyAdminRequest(request);
  if (!admin) {
    return NextResponse.json(
      { error: 'Unauthorized: verified admin session required.' },
      { status: 401 },
    );
  }

  let body: { changeId?: string } = {};
  try {
    body = (await request.json()) as { changeId?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const changeId = String(body.changeId ?? '').trim();
  if (!changeId) {
    return NextResponse.json({ error: 'changeId is required.' }, { status: 400 });
  }

  try {
    const change = await firestoreGetDoc<RuleChange>(
      'rule_changes',
      changeId,
      admin.idToken,
    );
    if (!change) {
      return NextResponse.json({ error: 'Rule change not found.' }, { status: 404 });
    }
    if (change.reverted) {
      return NextResponse.json(
        { error: 'Rule change already undone.' },
        { status: 409 },
      );
    }

    const nowIso = new Date().toISOString();
    const restoredRule: SupplierRule = change.before
      ? { ...change.before, updatedAt: nowIso }
      : {
          supplierId: change.supplierId,
          supplierName: change.supplierName,
          score: 75,
          priorityWeight: 0,
          blocked: false,
          reason: 'Reverted to initial neutral baseline.',
          updatedAt: nowIso,
        };

    await Promise.all([
      firestoreSetDoc(
        'supplier_rules',
        change.supplierId,
        restoredRule as unknown as Record<string, unknown>,
        admin.idToken,
      ),
      firestoreSetDoc(
        'rule_changes',
        changeId,
        {
          ...change,
          id: undefined,
          reverted: true,
          revertedAt: nowIso,
        },
        admin.idToken,
      ),
    ]);

    return NextResponse.json({
      revertedChangeId: changeId,
      restoredRule,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to undo rule change.',
      },
      { status: 500 },
    );
  }
}
