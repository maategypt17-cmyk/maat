import { NextResponse } from 'next/server';
import { hasPaymobConfig } from '@/lib/paymob';

export const dynamic = 'force-dynamic';

const AUTH_PROBE_TTL_MS = 5 * 60 * 1000;
let cachedProbe: { ok: boolean; checkedAt: number } | null = null;

async function probePaymobAuth(): Promise<boolean> {
  const apiKey = process.env.PAYMOB_API_KEY?.trim();
  if (!apiKey) return false;

  const now = Date.now();
  if (cachedProbe && now - cachedProbe.checkedAt < AUTH_PROBE_TTL_MS) {
    return cachedProbe.ok;
  }

  try {
    const res = await fetch('https://accept.paymob.com/api/auth/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey }),
      cache: 'no-store',
    });
    const ok = res.ok;
    cachedProbe = { ok, checkedAt: now };
    return ok;
  } catch {
    cachedProbe = { ok: false, checkedAt: now };
    return false;
  }
}

export async function GET() {
  const configured = hasPaymobConfig();
  const paymobConnected = configured ? await probePaymobAuth() : false;
  const bostaConnected = Boolean(process.env.BOSTA_API_KEY?.trim());

  return NextResponse.json({
    paymobConnected,
    bostaConnected,
    mode: paymobConnected ? 'live' : 'unavailable',
  });
}
