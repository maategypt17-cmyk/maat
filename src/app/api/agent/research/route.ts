import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import {
  firestoreListCollection,
  verifyAdminRequest,
} from '@/lib/server-firebase';
import { selectBestSupplierCandidate } from '@/lib/buying-agent';
import type {
  AgentCandidate,
  DestinationCountry,
  Supplier,
  SupplierRule,
} from '@/types/maat';
import { DESTINATION_TRANSIT_DAYS } from '@/lib/delivery';

export const dynamic = 'force-dynamic';

interface ResearchRequestBody {
  itemTitle?: string;
  category?: string;
  destinationCountry?: DestinationCountry;
  budgetUsd?: number;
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

  let body: ResearchRequestBody = {};
  try {
    body = (await request.json()) as ResearchRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const itemTitle = String(body.itemTitle ?? '').trim();
  if (!itemTitle) {
    return NextResponse.json(
      { error: 'itemTitle is required for supplier research.' },
      { status: 400 },
    );
  }

  const destinationCountry: DestinationCountry =
    body.destinationCountry && body.destinationCountry in DESTINATION_TRANSIT_DAYS
      ? body.destinationCountry
      : 'EG_CAIRO';
  const transitExtra = DESTINATION_TRANSIT_DAYS[destinationCountry] ?? 0;

  try {
    const [suppliers, supplierRules] = await Promise.all([
      firestoreListCollection<Supplier>('suppliers', admin.idToken),
      firestoreListCollection<SupplierRule>('supplier_rules', admin.idToken),
    ]);

    const whitelistedSuppliers = suppliers.filter((s) => s.whitelisted);
    const ruleMap = new Map(supplierRules.map((r) => [r.supplierId, r]));

    const candidates: AgentCandidate[] = whitelistedSuppliers.map((sup) => {
      const baseDays = Math.max(1, Number(sup.leadTimeDays) || 3);
      const estimatedShippingDays = baseDays + transitExtra;
      const budgetEstimate = Number(body.budgetUsd) > 0 ? Number(body.budgetUsd) : 35;
      const unitCostUsd = Math.round(budgetEstimate * 0.68 * 100) / 100;
      const shipCostUsd = destinationCountry.startsWith('EG') ? 6 : 18;
      return {
        supplierId: sup.id,
        supplierName: sup.name,
        country: sup.country,
        productTitle: itemTitle,
        unitCostUsd,
        shipCostUsd,
        totalCostUsd: Math.round((unitCostUsd + shipCostUsd) * 100) / 100,
        estimatedShippingDays,
        source: 'whitelisted_catalog',
        notes: `${sup.country} · ${sup.paymentTerms} · ${
          ruleMap.get(sup.id)?.reason ?? 'Whitelisted supplier'
        }`,
      };
    });

    let geminiResearchSummary = '';
    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (geminiApiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: geminiApiKey });
        const prompt = [
          `You are sourcing a single luxury retail product for MAAT Egypt.`,
          `Item: ${itemTitle}`,
          `Category: ${body.category ?? 'Objects'}`,
          `Destination: ${destinationCountry}`,
          `Notes: ${body.notes ?? 'None'}`,
          `Whitelisted suppliers in catalog: ${
            whitelistedSuppliers.length > 0
              ? whitelistedSuppliers
                  .map(
                    (s) =>
                      `${s.name} (${s.country}, lead ${s.leadTimeDays}d, terms ${s.paymentTerms})`,
                  )
                  .join('; ')
              : 'None registered yet'
          }.`,
          `In 2 concise sentences, evaluate sourcing feasibility prioritizing the shortest shipping time to ${destinationCountry} and specify any customs/material checks required.`,
        ].join('\n');

        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input: prompt,
          store: false,
        });

        const modelStep = (
          interaction.steps as Array<{
            type?: string;
            content?: Array<{ type?: string; text?: string }>;
          }> | undefined
        )?.find((s) => s.type === 'model_output');
        const textPart = modelStep?.content?.find((c) => c.type === 'text');
        if (textPart?.text) {
          geminiResearchSummary = textPart.text.trim();
        }
      } catch (err) {
        console.warn('Gemini research fallback to whitelisted ledger:', err);
      }
    }

    const recommended = selectBestSupplierCandidate(candidates, supplierRules);

    return NextResponse.json({
      itemTitle,
      destinationCountry,
      candidates,
      recommended,
      geminiUsed: Boolean(geminiResearchSummary),
      geminiResearchSummary:
        geminiResearchSummary ||
        (whitelistedSuppliers.length === 0
          ? 'No whitelisted suppliers registered in Firestore yet. Add a supplier in the Suppliers tab first.'
          : 'Ranked whitelisted suppliers strictly by shortest estimated shipping days to the selected market.'),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to research suppliers from Firestore.',
      },
      { status: 500 },
    );
  }
}
