import { NextResponse } from 'next/server';
import { buildPaymobIframeUrl, hasPaymobConfig } from '@/lib/paymob';
import { isValidOrderNumberFormat } from '@/lib/order-integrity';

export const dynamic = 'force-dynamic';

interface IntentionRequestBody {
  orderNumber?: string;
  trackingToken?: string;
  amountEgp?: number;
  currency?: string;
  billingData?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    city?: string;
    governorate?: string;
    address?: string;
    country?: string;
  };
}

export async function POST(request: Request) {
  if (!hasPaymobConfig()) {
    return NextResponse.json(
      { error: 'PAYMOB_NOT_CONFIGURED' },
      { status: 503 },
    );
  }

  let body: IntentionRequestBody;
  try {
    body = (await request.json()) as IntentionRequestBody;
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const orderNumber = String(body.orderNumber ?? '').trim();
  const amountEgp = Number(body.amountEgp ?? 0);
  if (
    !isValidOrderNumberFormat(orderNumber) ||
    !Number.isFinite(amountEgp) ||
    amountEgp <= 0
  ) {
    return NextResponse.json({ error: 'INVALID_ORDER_PAYLOAD' }, { status: 400 });
  }

  const amountCents = Math.round(amountEgp * 100);
  const apiKey = process.env.PAYMOB_API_KEY!.trim();
  const integrationId = Number(process.env.PAYMOB_INTEGRATION_ID!.trim());
  const iframeId = process.env.PAYMOB_IFRAME_ID!.trim();

  if (!Number.isInteger(integrationId) || integrationId <= 0) {
    return NextResponse.json(
      { error: 'PAYMOB_INTEGRATION_INVALID' },
      { status: 503 },
    );
  }

  try {
    const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey }),
      cache: 'no-store',
    });
    if (!authRes.ok) {
      return NextResponse.json(
        { error: 'PAYMOB_AUTH_FAILED' },
        { status: 502 },
      );
    }
    const authJson = (await authRes.json()) as { token?: string };
    const authToken = authJson.token;
    if (!authToken) {
      return NextResponse.json(
        { error: 'PAYMOB_AUTH_TOKEN_MISSING' },
        { status: 502 },
      );
    }

    const orderRes = await fetch('https://accept.paymob.com/api/ecommerce/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authToken,
        delivery_needed: 'false',
        amount_cents: String(amountCents),
        currency: 'EGP',
        merchant_order_id: orderNumber,
        items: [],
      }),
      cache: 'no-store',
    });
    if (!orderRes.ok) {
      return NextResponse.json(
        { error: 'PAYMOB_ORDER_FAILED' },
        { status: 502 },
      );
    }
    const orderJson = (await orderRes.json()) as { id?: number | string };
    if (!orderJson.id) {
      return NextResponse.json(
        { error: 'PAYMOB_ORDER_ID_MISSING' },
        { status: 502 },
      );
    }

    const b = body.billingData ?? {};
    const payKeyRes = await fetch(
      'https://accept.paymob.com/api/acceptance/payment_keys',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          auth_token: authToken,
          amount_cents: String(amountCents),
          expiration: 3600,
          order_id: String(orderJson.id),
          currency: 'EGP',
          integration_id: integrationId,
          billing_data: {
            apartment: 'NA',
            email: b.email?.trim() || 'guest@maat-store.com',
            floor: 'NA',
            first_name: b.firstName?.trim() || 'MAAT',
            street: b.address?.trim() || 'Cairo',
            building: 'NA',
            phone_number: b.phone?.trim() || '+201000000000',
            shipping_method: 'PKG',
            postal_code: '11511',
            city: b.city?.trim() || 'Cairo',
            country: b.country?.trim() || 'EG',
            last_name: b.lastName?.trim() || 'Customer',
            state: b.governorate?.trim() || 'Cairo',
          },
        }),
        cache: 'no-store',
      },
    );
    if (!payKeyRes.ok) {
      return NextResponse.json(
        { error: 'PAYMOB_PAYMENT_KEY_FAILED' },
        { status: 502 },
      );
    }
    const payKeyJson = (await payKeyRes.json()) as { token?: string };
    if (!payKeyJson.token) {
      return NextResponse.json(
        { error: 'PAYMOB_PAYMENT_KEY_MISSING' },
        { status: 502 },
      );
    }

    return NextResponse.json({
      iframeUrl: buildPaymobIframeUrl(iframeId, payKeyJson.token),
      paymobOrderId: String(orderJson.id),
      mode: 'live',
    });
  } catch {
    return NextResponse.json(
      { error: 'PAYMOB_UNREACHABLE' },
      { status: 502 },
    );
  }
}
