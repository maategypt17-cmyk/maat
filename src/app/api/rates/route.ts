import { NextResponse } from 'next/server';
import {
  CURRENCY_RATES_FROM_EGP,
  type LiveRatesPayload,
} from '@/lib/currency';

export const revalidate = 3600;

export async function GET() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('https://open.er-api.com/v6/latest/EGP', {
      signal: controller.signal,
      next: { revalidate: 3600 },
    });
    clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as {
        result?: string;
        rates?: Record<string, number>;
        time_last_update_utc?: string;
      };
      if (
        json.result === 'success' &&
        json.rates &&
        typeof json.rates.USD === 'number' &&
        typeof json.rates.SAR === 'number' &&
        typeof json.rates.AED === 'number'
      ) {
        const payload: LiveRatesPayload = {
          base: 'EGP',
          rates: {
            EGP: 1,
            USD: Number(json.rates.USD.toFixed(5)),
            SAR: Number(json.rates.SAR.toFixed(5)),
            AED: Number(json.rates.AED.toFixed(5)),
          },
          source: 'live_fx',
          updatedAt: json.time_last_update_utc || new Date().toISOString(),
        };
        return NextResponse.json(payload);
      }
    }
  } catch {
    // Fall back gracefully when live FX endpoint is unavailable
  }

  const fallback: LiveRatesPayload = {
    base: 'EGP',
    rates: CURRENCY_RATES_FROM_EGP,
    source: 'fallback',
    updatedAt: new Date().toISOString(),
  };
  return NextResponse.json(fallback);
}
