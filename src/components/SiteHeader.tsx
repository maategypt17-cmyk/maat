'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { useStore } from './StoreProvider';
import { SUPPORTED_CURRENCIES, formatNumber } from '@/lib/currency';
import type { CurrencyCode, Locale } from '@/types/maat';

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = useTranslations('nav');
  const tBrand = useTranslations('brand');
  const pathname = usePathname();
  const { currency, setCurrency, bagCount } = useStore();
  const otherLocale: Locale = locale === 'ar' ? 'en' : 'ar';

  return (
    <header className="w-full border-b border-[rgba(23,22,20,0.14)] bg-[#F6F2EA]">
      <div className="mx-auto max-w-[1280px] h-14 px-4 sm:px-8 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="text-sm sm:text-base font-normal tracking-[0.22em] text-[#171614] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#785A32]"
        >
          {tBrand('wordmark')}
        </Link>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-8 text-[13px] text-[#171614]"
        >
          <Link
            href="/collection"
            className="hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0"
          >
            {t('collection')}
          </Link>
          <Link
            href="/demand"
            className="hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0"
          >
            {t('demand')}
          </Link>
          <Link
            href="/tracking"
            className="hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0"
          >
            {t('tracking')}
          </Link>
          <Link
            href="/about"
            className="hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0"
          >
            {t('about')}
          </Link>
        </nav>

        <div className="flex items-center gap-3 sm:gap-5 text-[13px] shrink-0">
          <Link
            href={pathname || '/'}
            locale={otherLocale}
            className="text-[#171614] hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 py-2"
          >
            {t('language')}
          </Link>

          <label className="flex items-center">
            <span className="sr-only">{t('currencyLabel')}</span>
            <select
              aria-label={t('currencyLabel')}
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="bg-transparent text-[#171614] text-[13px] py-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#785A32] tabular-nums"
            >
              {SUPPORTED_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </label>

          <Link
            href="/bag"
            className="text-[#171614] hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 py-2 tabular-nums"
          >
            {t('bag')} ({formatNumber(bagCount, locale)})
          </Link>
        </div>
      </div>
    </header>
  );
}
