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
  const { currency, rates, locale } = useStore();
  if (!Number.isFinite(amountEgp) || amountEgp <= 0) {
    return null;
  }
  return (
    <span className={className} suppressHydrationWarning>
      {formatMoney(amountEgp, currency, locale, rates)}
    </span>
  );
}
