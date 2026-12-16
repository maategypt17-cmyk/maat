import type { CurrencyCode, Locale } from '@/types/maat';

/**
 * Fallback display conversion rates relative to EGP when live FX feed is unreachable.
 * All authoritative order ledger amounts settle in EGP.
 */
export const CURRENCY_RATES_FROM_EGP: Record<CurrencyCode, number> = {
  EGP: 1,
  USD: 0.02,
  SAR: 0.075,
  AED: 0.0734,
};

export const SUPPORTED_CURRENCIES: CurrencyCode[] = ['EGP', 'USD', 'SAR', 'AED'];

export interface LiveRatesPayload {
  base: 'EGP';
  rates: Record<CurrencyCode, number>;
  source: 'live_fx' | 'fallback';
  updatedAt: string;
}

export const SUPPORTED_LOCALES_META: Record<
  Locale,
  { label: string; dir: 'rtl' | 'ltr'; bcp47: string }
> = {
  ar: { label: 'العربية', dir: 'rtl', bcp47: 'ar-EG-u-nu-latn' },
  en: { label: 'English', dir: 'ltr', bcp47: 'en-EG' },
};

export function convertFromEgp(
  amountEgp: number,
  currency: CurrencyCode,
  rates: Record<CurrencyCode, number> = CURRENCY_RATES_FROM_EGP,
): number {
  const rate = rates[currency] ?? CURRENCY_RATES_FROM_EGP[currency] ?? 1;
  const converted = amountEgp * rate;
  return currency === 'EGP'
    ? Math.round(converted)
    : Math.round(converted * 100) / 100;
}

export function convertUsdToEgp(
  amountUsd: number,
  rates: Record<CurrencyCode, number> = CURRENCY_RATES_FROM_EGP,
): number {
  const usdPerEgp = rates.USD || CURRENCY_RATES_FROM_EGP.USD;
  if (usdPerEgp <= 0) return Math.round(amountUsd / 0.02);
  return Math.round(amountUsd / usdPerEgp);
}

export function formatMoney(
  amountEgp: number,
  currency: CurrencyCode,
  locale: Locale,
  rates: Record<CurrencyCode, number> = CURRENCY_RATES_FROM_EGP,
): string {
  const value = convertFromEgp(amountEgp, currency, rates);
  const intlLocale = locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-EG';
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'EGP' ? 0 : 2,
    minimumFractionDigits: currency === 'EGP' ? 0 : 2,
  }).format(value);
}

export function formatUsd(amountUsd: number, locale: Locale): string {
  const intlLocale = locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(amountUsd);
}

export function formatNumber(value: number, locale: Locale): string {
  const intlLocale = locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-EG';
  return new Intl.NumberFormat(intlLocale).format(value);
}
