import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * TODO (Starter Tier):
 * Server-side webhook persistence into Firestore requires Firebase Admin SDK /
 * elevated service-account credentials not enabled on the Starter Tier.
 * Payment intention and redirect confirmation are verified client-side and
 * via stateless HMAC verification in /api/payment/verify.
 *
 * This stub acknowledges Paymob webhook deliveries with HTTP 200 without
 * writing to Firestore so builds and webhook retries stay clean.
 */
export async function POST() {
  return NextResponse.json(
    {
      received: true,
      persisted: false,
      todo: 'Starter Tier webhook stub: returns 200 without writing to Firestore.',
    },
    { status: 200 },
  );
}
