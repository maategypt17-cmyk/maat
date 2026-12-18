import { NextResponse } from 'next/server';
import { verifyPaymobHmac } from '@/lib/paymob';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const hmacSecret = process.env.PAYMOB_HMAC_SECRET?.trim() ?? '';
  if (!hmacSecret) {
    return NextResponse.json(
      { verified: false, error: 'PAYMOB_HMAC_NOT_CONFIGURED' },
      { status: 503 },
    );
  }

  let body: { params?: Record<string, string>; hmac?: string } = {};
  try {
    body = (await request.json()) as {
      params?: Record<string, string>;
      hmac?: string;
    };
  } catch {
    return NextResponse.json(
      { verified: false, error: 'INVALID_JSON' },
      { status: 400 },
    );
  }

  const params = body.params ?? {};
  const providedHmac = String(body.hmac ?? params.hmac ?? '').trim();
  const verified = verifyPaymobHmac(params, providedHmac, hmacSecret);

  if (!verified) {
    return NextResponse.json(
      { verified: false, error: 'INVALID_HMAC' },
      { status: 400 },
    );
  }

  const success = String(params.success ?? '').toLowerCase() === 'true';
  const pending = String(params.pending ?? '').toLowerCase() === 'true';
  const paymentStatus = success
    ? 'card_paid'
    : pending
      ? 'card_pending'
      : 'card_failed';

  return NextResponse.json({
    verified: true,
    success,
    pending,
    paymentStatus,
    amountCents: Number(params.amount_cents ?? 0) || 0,
    merchantOrderId: params.merchant_order_id ?? '',
  });
}
