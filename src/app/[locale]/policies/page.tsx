'use client';

import { useTranslations } from 'next-intl';
import { useStore } from '@/components/StoreProvider';
import { formatMoney } from '@/lib/currency';
import {
  SHORTEST_MARKETS_FIRST,
  calculateDeliveryWindowDays,
  calculateShippingEgp,
} from '@/lib/delivery';

export default function PoliciesPage() {
  const t = useTranslations('policies');
  const tDest = useTranslations('destinations');
  const { locale, currency, rates, settings } = useStore();

  const sections = [
    { title: t('deliveryTitle'), body: t('deliveryBody') },
    { title: t('returnsTitle'), body: t('returnsBody') },
    { title: t('privacyTitle'), body: t('privacyBody') },
    { title: t('termsTitle'), body: t('termsBody') },
  ];

  return (
    <div className="mx-auto max-w-[820px] px-4 sm:px-8 py-10 sm:py-16 space-y-12">
      <h1 className="font-display text-[32px] font-normal text-[#171614] border-b border-[rgba(23,22,20,0.14)] pb-6">
        {t('title')}
      </h1>

      <div className="divide-y divide-[rgba(23,22,20,0.14)]">
        {sections.map((section) => (
          <section key={section.title} className="py-8 space-y-2">
            <h2 className="text-[17px] font-normal text-[#171614]">
              {section.title}
            </h2>
            <p className="text-[14px] leading-[1.8] text-[#5A554C]">
              {section.body}
            </p>
          </section>
        ))}
      </div>

      <section className="border-t border-[rgba(23,22,20,0.14)] pt-8 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-[22px] font-normal text-[#171614]">
            {t('deliveryTableTitle')}
          </h2>
          {settings.freeShippingThresholdEgp > 0 && (
            <p className="text-[13px] text-[#785A32]" suppressHydrationWarning>
              {t('freeAboveNote', {
                amount: formatMoney(
                  settings.freeShippingThresholdEgp,
                  currency,
                  locale,
                  rates,
                ),
              })}
            </p>
          )}
        </div>

        <div className="overflow-x-auto border border-[rgba(23,22,20,0.14)]">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[rgba(23,22,20,0.14)] bg-[#EFEAE0]/60 text-[#5A554C]">
                <th className="py-3 px-4 font-normal text-start">
                  {t('colDestination')}
                </th>
                <th className="py-3 px-4 font-normal text-start">
                  {t('colStandard')}
                </th>
                <th className="py-3 px-4 font-normal text-start">
                  {t('colExpress')}
                </th>
                <th className="py-3 px-4 font-normal text-start">
                  {t('colWindow')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(23,22,20,0.1)]">
              {SHORTEST_MARKETS_FIRST.map((dest) => {
                const standardFee = calculateShippingEgp(dest, 'standard');
                const expressFee = calculateShippingEgp(dest, 'express');
                const win = calculateDeliveryWindowDays(3, 6, dest, 'standard');
                return (
                  <tr key={dest}>
                    <td className="py-3 px-4 text-[#171614]">{tDest(dest)}</td>
                    <td className="py-3 px-4 tabular-nums text-[#171614]" suppressHydrationWarning>
                      {formatMoney(standardFee, currency, locale, rates)}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-[#171614]" suppressHydrationWarning>
                      {formatMoney(expressFee, currency, locale, rates)}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-[#5A554C]">
                      {t('daysRange', { min: win.minDays, max: win.maxDays })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
