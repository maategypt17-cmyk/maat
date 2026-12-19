'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { formatMoney, formatNumber } from '@/lib/currency';
import {
  SHORTEST_MARKETS_FIRST,
  calculateDeliveryWindowDays,
  calculateShippingEgp,
} from '@/lib/delivery';

export default function HelpPage() {
  const t = useTranslations('help');
  const tPol = useTranslations('policies');
  const tDest = useTranslations('destinations');
  const { locale, currency, rates, settings, paymobConnected } = useStore();

  const codMax = settings.codMaxOrderEgp ?? 15000;
  const cutoffHour = settings.orderCutoffHourCairo ?? 15;

  return (
    <div className="mx-auto max-w-[900px] px-4 sm:px-8 py-14 sm:py-24 space-y-14">
      <div className="border-b border-line pb-8 space-y-3">
        <h1 className="font-display text-[36px] sm:text-[50px] font-normal text-green leading-[1.12]">
          {t('title')}
        </h1>
        <p className="text-[17px] text-muted max-w-[60ch]">{t('subtitle')}</p>
      </div>

      {/* 1. Delivery */}
      <section className="space-y-4 border-b border-line pb-12">
        <h2 className="font-display text-[28px] font-normal text-green">
          {t('deliveryHeading')}
        </h2>
        <p className="text-[16px] leading-[1.9] text-muted max-w-[65ch]">
          {t('deliverySummary', { hour: formatNumber(cutoffHour, locale) })}
        </p>
        <div className="overflow-x-auto pt-2">
          <table className="w-full text-[14px] border-collapse">
            <thead>
              <tr className="border-b border-gold/60 text-gold text-[13px]">
                <th className="py-3 pe-4 font-normal text-start">
                  {tPol('colDestination')}
                </th>
                <th className="py-3 px-4 font-normal text-start">
                  {tPol('colStandard')}
                </th>
                <th className="py-3 ps-4 font-normal text-start">
                  {tPol('colWindow')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SHORTEST_MARKETS_FIRST.map((dest) => {
                const fee = calculateShippingEgp(
                  dest,
                  'standard',
                  settings.shippingRatesEgp,
                  settings.expressSurchargeEgp,
                );
                const win = calculateDeliveryWindowDays(3, 6, dest, 'standard');
                return (
                  <tr key={dest}>
                    <td className="py-3.5 pe-4 text-ink">{tDest(dest)}</td>
                    <td className="py-3.5 px-4 tabular-nums text-green whitespace-nowrap" suppressHydrationWarning>
                      {formatMoney(fee, currency, locale, rates)}
                    </td>
                    <td className="py-3.5 ps-4 tabular-nums text-muted whitespace-nowrap">
                      {tPol('daysRange', {
                        min: formatNumber(win.minDays, locale),
                        max: formatNumber(win.maxDays, locale),
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Payment methods & COD rules */}
      <section className="space-y-4 border-b border-line pb-12">
        <h2 className="font-display text-[28px] font-normal text-green">
          {t('paymentHeading')}
        </h2>
        <ul className="space-y-2.5 text-[15px] leading-[1.9] text-ink list-disc ps-5 max-w-[65ch]">
          <li>
            {t('codRuleFee', {
              fee: formatMoney(settings.codFeeEgp, currency, locale, rates),
            })}
          </li>
          <li>
            {t('codRuleCap', {
              max: formatMoney(codMax, currency, locale, rates),
            })}
          </li>
          <li>{t('codRuleRefused')}</li>
          {settings.instaPayHandle && (
            <li>
              {t('transferMethodLine', {
                method: 'InstaPay',
                handle: settings.instaPayHandle,
              })}
            </li>
          )}
          {settings.walletNumber && (
            <li>
              {t('transferMethodLine', {
                method: locale === 'ar' ? 'المحفظة الإلكترونية' : 'Mobile Wallet',
                handle: settings.walletNumber,
              })}
            </li>
          )}
          {paymobConnected && <li>{t('cardMethodLine')}</li>}
        </ul>
      </section>

      {/* 3. Returns */}
      <section className="space-y-4 border-b border-line pb-12">
        <h2 className="font-display text-[28px] font-normal text-green">
          {t('returnsHeading')}
        </h2>
        <p className="text-[16px] leading-[1.9] text-muted max-w-[65ch]">
          {t('returnsSummary')}
        </p>
        <div className="flex flex-wrap gap-6 text-[14px]">
          <Link
            href="/returns"
            className="text-green border-b border-green hover:text-gold hover:border-gold maat-transition"
          >
            {t('returnsLink')}
          </Link>
          <Link
            href="/policies"
            className="text-green border-b border-green hover:text-gold hover:border-gold maat-transition"
          >
            {t('policiesLink')}
          </Link>
        </div>
      </section>

      {/* 4. Sizing & Gift Packaging */}
      <section className="space-y-4 border-b border-line pb-12">
        <h2 className="font-display text-[28px] font-normal text-green">
          {t('sizingHeading')}
        </h2>
        <p className="text-[16px] leading-[1.9] text-muted max-w-[65ch]">
          {t('sizingSummary')}
        </p>
        <Link
          href="/size-guide"
          className="inline-block text-[14px] text-green border-b border-green hover:text-gold hover:border-gold maat-transition"
        >
          {t('sizeGuideLink')}
        </Link>
      </section>

      {/* 5. Custom demand & Contact */}
      <section className="space-y-4">
        <h2 className="font-display text-[28px] font-normal text-green">
          {t('demandHeading')}
        </h2>
        <p className="text-[16px] leading-[1.9] text-muted max-w-[65ch]">
          {t('demandSummary')}
        </p>
        <div className="flex flex-wrap gap-6 text-[14px] pt-1">
          <Link
            href="/demand"
            className="maat-btn-primary inline-flex items-center px-7 text-[14px]"
          >
            {t('demandCta')}
          </Link>
          <Link
            href="/contact"
            className="maat-btn-secondary inline-flex items-center px-7 text-[14px]"
          >
            {t('contactCta')}
          </Link>
        </div>
      </section>
    </div>
  );
}
