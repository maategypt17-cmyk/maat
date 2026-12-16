import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const paymobConnected = Boolean(
    process.env.PAYMOB_API_KEY &&
      process.env.PAYMOB_IFRAME_ID &&
      process.env.PAYMOB_HMAC_SECRET,
  );
  const bostaConnected = Boolean(process.env.BOSTA_API_KEY);

  return NextResponse.json({
    paymobConnected,
    bostaConnected,
  });
}
