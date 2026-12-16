import type { CurrencyCode, Locale } from '@/types/maat';

/**
 * Indicative display conversion rates relative to EGP.
 * All authoritative order ledger amounts settle in EGP.
 */
export const CURRENCY_RATES_FROM_EGP: Record<CurrencyCode, number> = {
  EGP: 1,
  USD: 0.02,
  SAR: 0.075,
  AED: 0.0734,
};

export const SUPPORTED_CURRENCIES: CurrencyCode[] = ['EGP', 'USD', 'SAR', 'AED'];

export function convertFromEgp(amountEgp: number, currency: CurrencyCode): number {
  const rate = CURRENCY_RATES_FROM_EGP[currency] ?? 1;
  const converted = amountEgp * rate;
  return currency === 'EGP' ? Math.round(converted) : Math.round(converted * 100) / 100;
}

export function formatMoney(
  amountEgp: number,
  currency: CurrencyCode,
  locale: Locale,
): string {
  const value = convertFromEgp(amountEgp, currency);
  const intlLocale = locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-EG';
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'EGP' ? 0 : 2,
    minimumFractionDigits: currency === 'EGP' ? 0 : 2,
  }).format(value);
}

export function formatNumber(value: number, locale: Locale): string {
  const intlLocale = locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-EG';
  return new Intl.NumberFormat(intlLocale).format(value);
}
