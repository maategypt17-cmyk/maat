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
    <div className="mx-auto max-w-[840px] px-4 sm:px-8 py-14 sm:py-24 space-y-14">
      <h1 className="font-display text-[34px] sm:text-[46px] font-normal text-green leading-[1.15] border-b border-line pb-8">
        {t('title')}
      </h1>

      <div className="divide-y divide-line">
        {sections.map((section) => (
          <section key={section.title} className="py-9 space-y-3">
            <h2 className="font-display text-[24px] font-normal text-green">
              {section.title}
            </h2>
            <p className="text-[16px] leading-[1.9] text-muted max-w-[60ch]">
              {section.body}
            </p>
          </section>
        ))}
      </div>

      <section className="border-t border-gold/60 pt-10 space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-[28px] font-normal text-green">
            {t('deliveryTableTitle')}
          </h2>
          {settings.freeShippingThresholdEgp > 0 && (
            <p className="text-[14px] text-gold" suppressHydrationWarning>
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

        <div className="overflow-x-auto border-b border-line">
          <table className="w-full text-[14px] border-collapse">
            <thead>
              <tr className="border-b border-gold/60 text-gold text-[13px]">
                <th className="py-3.5 pe-4 font-normal text-start whitespace-nowrap">
                  {t('colDestination')}
                </th>
                <th className="py-3.5 px-4 font-normal text-start whitespace-nowrap">
                  {t('colStandard')}
                </th>
                <th className="py-3.5 px-4 font-normal text-start whitespace-nowrap">
                  {t('colExpress')}
                </th>
                <th className="py-3.5 ps-4 font-normal text-start whitespace-nowrap">
                  {t('colWindow')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SHORTEST_MARKETS_FIRST.map((dest) => {
                const standardFee = calculateShippingEgp(
                  dest,
                  'standard',
                  settings.shippingRatesEgp,
                  settings.expressSurchargeEgp,
                );
                const expressFee = calculateShippingEgp(
                  dest,
                  'express',
                  settings.shippingRatesEgp,
                  settings.expressSurchargeEgp,
                );
                const win = calculateDeliveryWindowDays(3, 6, dest, 'standard');
                return (
                  <tr key={dest}>
                    <td className="py-4 pe-4 text-ink">{tDest(dest)}</td>
                    <td className="py-4 px-4 tabular-nums text-green whitespace-nowrap" suppressHydrationWarning>
                      {formatMoney(standardFee, currency, locale, rates)}
                    </td>
                    <td className="py-4 px-4 tabular-nums text-green whitespace-nowrap" suppressHydrationWarning>
                      {formatMoney(expressFee, currency, locale, rates)}
                    </td>
                    <td className="py-4 ps-4 tabular-nums text-muted whitespace-nowrap">
                      {t('daysRange', { min: win.minDays, max: win.maxDays })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="border-t border-gold/60 pt-10 space-y-4">
        <h2 className="font-display text-[28px] font-normal text-green">
          {t('codRulesTitle')}
        </h2>
        <ul className="space-y-2.5 text-[15px] leading-[1.9] text-ink list-disc ps-5 max-w-[65ch]">
          <li suppressHydrationWarning>
            {t('codRuleFee', {
              fee: formatMoney(settings.codFeeEgp, currency, locale, rates),
            })}
          </li>
          <li suppressHydrationWarning>
            {t('codRuleCap', {
              max: formatMoney(
                settings.codMaxOrderEgp ?? 15000,
                currency,
                locale,
                rates,
              ),
            })}
          </li>
          <li>{t('codRuleRefused')}</li>
        </ul>
      </section>
    </div>
  );
}
