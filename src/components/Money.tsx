'use client';

import { useStore } from '@/components/StoreProvider';
import { formatMoney } from '@/lib/currency';

export function Money({
  amountEgp,
  className,
}: {
  amountEgp: number;
  className?: string;
}) {
  const { currency, currencyReady, rates, locale } = useStore();
  if (!currencyReady) {
    return (
      <span className={className} aria-hidden="true" suppressHydrationWarning>
        —
      </span>
    );
  }
  return (
    <span className={className} suppressHydrationWarning>
      {formatMoney(amountEgp, currency, locale, rates)}
    </span>
  );
}
