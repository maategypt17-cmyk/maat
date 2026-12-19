import type {
  DestinationCountry,
  Locale,
  OrderStatus,
  ShippingMethod,
} from '@/types/maat';

const CAIRO_WEEKEND_DAYS = new Set([5, 6]); // Friday (5) and Saturday (6)

/**
 * Markets ordered strictly from shortest shipping time to longest.
 */
export const SHORTEST_MARKETS_FIRST: DestinationCountry[] = [
  'EG_CAIRO',
  'EG_OTHER',
  'AE',
  'SA',
  'INTL',
];

export const DESTINATION_TRANSIT_DAYS: Record<DestinationCountry, number> = {
  EG_CAIRO: 0,
  EG_OTHER: 1,
  AE: 3,
  SA: 3,
  INTL: 5,
};

export const DESTINATION_SHIPPING_EGP: Record<DestinationCountry, number> = {
  EG_CAIRO: 75,
  EG_OTHER: 110,
  AE: 450,
  SA: 490,
  INTL: 850,
};

export const EXPRESS_SURCHARGE_EGP: Record<DestinationCountry, number> = {
  EG_CAIRO: 80,
  EG_OTHER: 95,
  AE: 180,
  SA: 180,
  INTL: 260,
};

export const EGYPT_COD_FEE_EGP = 35;

function getCairoDateParts(date: Date): {
  year: number;
  month: number;
  day: number;
  weekday: number;
} {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  });
  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    weekday: weekdayMap[get('weekday')] ?? 0,
  };
}

/**
 * Adds `workingDays` in Africa/Cairo (Sunday–Thursday working week)
 * and returns a UTC Date pinned to noon Cairo time for safe formatting.
 */
export function addCairoWorkingDays(startDate: Date, workingDays: number): Date {
  const safeDays = Math.max(1, Math.round(workingDays));
  const cairoStart = getCairoDateParts(startDate);
  const cursor = new Date(
    Date.UTC(cairoStart.year, cairoStart.month - 1, cairoStart.day, 10, 0, 0),
  );

  let added = 0;
  while (added < safeDays) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const dayOfWeek = cursor.getUTCDay();
    if (!CAIRO_WEEKEND_DAYS.has(dayOfWeek)) {
      added += 1;
    }
  }
  return cursor;
}

export function calculateDeliveryWindowDays(
  deliveryMinDays: number,
  deliveryMaxDays: number,
  destination: DestinationCountry = 'EG_CAIRO',
  shippingMethod: ShippingMethod = 'standard',
): { minDays: number; maxDays: number } {
  const transitExtra = DESTINATION_TRANSIT_DAYS[destination] ?? 0;
  const expressDiscount = shippingMethod === 'express' ? 1 : 0;
  const minDays = Math.max(1, Math.round(deliveryMinDays) + transitExtra - expressDiscount);
  const maxDays = Math.max(minDays, Math.round(deliveryMaxDays) + transitExtra - expressDiscount);
  return { minDays, maxDays };
}

export function calculatePromisedDeliveryDate(
  deliveryMinDays: number,
  deliveryMaxDays: number,
  destination: DestinationCountry = 'EG_CAIRO',
  now: Date = new Date(),
  shippingMethod: ShippingMethod = 'standard',
): Date {
  const { maxDays } = calculateDeliveryWindowDays(
    deliveryMinDays,
    deliveryMaxDays,
    destination,
    shippingMethod,
  );
  return addCairoWorkingDays(now, maxDays);
}

const ARABIC_WEEKDAYS = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];
const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];
const ENGLISH_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ENGLISH_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatArrivalDate(date: Date, locale: Locale): string {
  const parts = getCairoDateParts(date);
  if (locale === 'ar') {
    const weekday = ARABIC_WEEKDAYS[parts.weekday] ?? '';
    const month = ARABIC_MONTHS[parts.month - 1] ?? '';
    return `${weekday}، ${parts.day} ${month}`;
  }
  const weekday = ENGLISH_WEEKDAYS[parts.weekday] ?? '';
  const month = ENGLISH_MONTHS[parts.month - 1] ?? '';
  return `${weekday}, ${month} ${parts.day}`;
}

export function formatFullDate(isoOrDate: string | Date, locale: Locale): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return '';
  const parts = getCairoDateParts(d);
  if (locale === 'ar') {
    const month = ARABIC_MONTHS[parts.month - 1] ?? '';
    return `${parts.day} ${month} ${parts.year}`;
  }
  const month = ENGLISH_MONTHS[parts.month - 1] ?? '';
  return `${month} ${parts.day}, ${parts.year}`;
}

export function calculateShippingEgp(
  destination: DestinationCountry,
  shippingMethod: ShippingMethod = 'standard',
  ratesOverride?: Partial<Record<DestinationCountry, number>>,
  expressOverride?: Partial<Record<DestinationCountry, number>>,
): number {
  const overrideBase = ratesOverride?.[destination];
  const base =
    typeof overrideBase === 'number' && Number.isFinite(overrideBase) && overrideBase >= 0
      ? overrideBase
      : (DESTINATION_SHIPPING_EGP[destination] ?? 110);
  if (shippingMethod === 'express') {
    const overrideExpress = expressOverride?.[destination];
    const surcharge =
      typeof overrideExpress === 'number' && Number.isFinite(overrideExpress) && overrideExpress >= 0
        ? overrideExpress
        : (EXPRESS_SURCHARGE_EGP[destination] ?? 95);
    return base + surcharge;
  }
  return base;
}

export function calculateEffectiveShippingEgp(
  destination: DestinationCountry,
  shippingMethod: ShippingMethod,
  subtotalEgp: number,
  freeShippingThresholdEgp: number,
  ratesOverride?: Partial<Record<DestinationCountry, number>>,
  expressOverride?: Partial<Record<DestinationCountry, number>>,
): number {
  if (
    destination.startsWith('EG') &&
    shippingMethod === 'standard' &&
    freeShippingThresholdEgp > 0 &&
    subtotalEgp >= freeShippingThresholdEgp
  ) {
    return 0;
  }
  return calculateShippingEgp(
    destination,
    shippingMethod,
    ratesOverride,
    expressOverride,
  );
}

export function isCodEligible(destination: DestinationCountry): boolean {
  return destination === 'EG_CAIRO' || destination === 'EG_OTHER';
}

export function calculateCodFeeEgp(
  destination: DestinationCountry,
  paymentMethod: 'cod' | 'card' | 'instapay' | 'wallet',
  codFeeOverride?: number,
): number {
  if (paymentMethod !== 'cod') return 0;
  const fee =
    typeof codFeeOverride === 'number' && codFeeOverride >= 0
      ? codFeeOverride
      : EGYPT_COD_FEE_EGP;
  return isCodEligible(destination) ? fee : 0;
}

export function isValidEgyptianMobile(phone: string): boolean {
  const normalized = phone.replace(/[\s\-()]/g, '');
  return /^(?:\+?20)?0?1[0125]\d{8}$/.test(normalized);
}

export function isValidPhoneForDestination(
  phone: string,
  destination: DestinationCountry,
): boolean {
  if (destination === 'EG_CAIRO' || destination === 'EG_OTHER') {
    return isValidEgyptianMobile(phone);
  }
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 16;
}

export function isOrderDelayed(
  promisedDeliveryDate: string,
  status: OrderStatus,
  now: Date = new Date(),
): boolean {
  const terminal: OrderStatus[] = ['delivered', 'cancelled', 'refunded', 'rto'];
  if (terminal.includes(status)) return false;
  const promised = new Date(promisedDeliveryDate);
  if (Number.isNaN(promised.getTime())) return false;
  return now.getTime() > promised.getTime();
}
