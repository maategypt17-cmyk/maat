import { NextResponse } from 'next/server';
import { isValidOrderNumberFormat } from '@/lib/order-integrity';

export const dynamic = 'force-dynamic';

const DEFAULT_ALERT_RECIPIENT = 'maategypt17@gmail.com';
const DEFAULT_FROM_EMAIL = 'MAAT House <orders@maat-store.com>';

export async function GET() {
  const configured = Boolean(process.env.RESEND_API_KEY?.trim());
  const recipient =
    process.env.ORDER_ALERT_EMAIL?.trim() || DEFAULT_ALERT_RECIPIENT;
  return NextResponse.json({
    configured,
    recipientConfigured: Boolean(recipient),
  });
}

interface NotifyBody {
  orderNumber?: string;
  totalEgp?: number;
  paymentMethod?: string;
  destinationCountry?: string;
  customerName?: string;
  itemsCount?: number;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export async function POST(request: Request) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({
      sent: false,
      configured: false,
      reason: 'RESEND_API_KEY not configured',
    });
  }

  let body: NotifyBody = {};
  try {
    body = (await request.json()) as NotifyBody;
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const orderNumber = String(body.orderNumber ?? '').trim();
  if (!isValidOrderNumberFormat(orderNumber)) {
    return NextResponse.json({ error: 'INVALID_ORDER_NUMBER' }, { status: 400 });
  }

  const recipient =
    process.env.ORDER_ALERT_EMAIL?.trim() || DEFAULT_ALERT_RECIPIENT;
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;
  const totalEgp = Number(body.totalEgp ?? 0);
  const paymentMethod = String(body.paymentMethod ?? 'cod').toUpperCase();
  const destinationCountry = String(body.destinationCountry ?? 'EG_CAIRO');
  const customerName = String(body.customerName ?? 'Guest').slice(0, 120);
  const itemsCount = Number(body.itemsCount ?? 1);

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipient],
        subject: `MAAT Order ${orderNumber} · ${totalEgp} EGP (${paymentMethod})`,
        text: [
          `New order placed at MAAT`,
          `Order Number: ${orderNumber}`,
          `Customer: ${customerName}`,
          `Items: ${itemsCount}`,
          `Destination: ${destinationCountry}`,
          `Payment: ${paymentMethod}`,
          `Authoritative Total: ${totalEgp} EGP`,
        ].join('\n'),
        html: `
          <div style="font-family: Georgia, serif; color: #171614; background: #F6F2EA; padding: 24px; border: 1px solid rgba(23,22,20,0.16);">
            <h2 style="font-weight: 400; margin: 0 0 12px;">MAAT · New Order ${escapeHtml(orderNumber)}</h2>
            <p style="margin: 4px 0;">Customer: <strong>${escapeHtml(customerName)}</strong></p>
            <p style="margin: 4px 0;">Items: ${escapeHtml(String(itemsCount))}</p>
            <p style="margin: 4px 0;">Destination: ${escapeHtml(destinationCountry)}</p>
            <p style="margin: 4px 0;">Payment Method: ${escapeHtml(paymentMethod)}</p>
            <p style="margin: 8px 0 0; font-size: 16px;">Total: <strong>${escapeHtml(String(totalEgp))} EGP</strong></p>
          </div>
        `,
      }),
      cache: 'no-store',
    });

    if (!res.ok) {
      return NextResponse.json(
        { sent: false, configured: true, reason: `Resend HTTP ${res.status}` },
        { status: 502 },
      );
    }

    return NextResponse.json({ sent: true, configured: true });
  } catch {
    return NextResponse.json(
      { sent: false, configured: true, reason: 'Resend transport failure' },
      { status: 502 },
    );
  }
}
