'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { useStore } from './StoreProvider';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { SUPPORTED_CURRENCIES, formatNumber } from '@/lib/currency';
import type { CurrencyCode, Locale } from '@/types/maat';

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = useTranslations('nav');
  const tBrand = useTranslations('brand');
  const pathname = usePathname();
  const { currency, setCurrency, bagCount } = useStore();
  const { isInstallable, install } = usePWAInstall();
  const otherLocale: Locale = locale === 'ar' ? 'en' : 'ar';

  return (
    <header className="w-full border-b border-[rgba(23,22,20,0.14)] bg-[#F6F2EA]">
      <div className="mx-auto max-w-[1280px] min-h-14 px-4 sm:px-8 flex items-center justify-between gap-2 sm:gap-4">
        <Link
          href="/"
          className="min-h-[44px] inline-flex items-center text-sm sm:text-base font-normal tracking-[0.18em] sm:tracking-[0.22em] text-[#171614] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#785A32]"
        >
          {tBrand('wordmark')}
        </Link>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 lg:gap-8 text-[13px] text-[#171614]"
        >
          <Link
            href="/collection"
            className="min-h-[44px] inline-flex items-center hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0"
          >
            {t('collection')}
          </Link>
          <Link
            href="/demand"
            className="min-h-[44px] inline-flex items-center hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0"
          >
            {t('demand')}
          </Link>
          <Link
            href="/tracking"
            className="min-h-[44px] inline-flex items-center hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0"
          >
            {t('tracking')}
          </Link>
          <Link
            href="/about"
            className="min-h-[44px] inline-flex items-center hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0"
          >
            {t('about')}
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-4 text-[13px] shrink-0">
          {isInstallable && (
            <button
              type="button"
              onClick={() => void install()}
              className="min-h-[44px] px-3 inline-flex items-center border border-[rgba(23,22,20,0.22)] text-[#171614] hover:border-[#171614] maat-transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('install')}
            </button>
          )}

          <Link
            href={pathname || '/'}
            locale={otherLocale}
            className="min-h-[44px] px-1.5 inline-flex items-center text-[#171614] hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0"
          >
            {t('language')}
          </Link>

          <label className="min-h-[44px] inline-flex items-center">
            <span className="sr-only">{t('currencyLabel')}</span>
            <select
              aria-label={t('currencyLabel')}
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="min-h-[44px] bg-transparent text-[#171614] text-[13px] px-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#785A32] tabular-nums"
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
            className="min-h-[44px] px-1.5 inline-flex items-center text-[#171614] hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 tabular-nums"
          >
            {t('bag')} ({formatNumber(bagCount, locale)})
          </Link>
        </div>
      </div>

      {/* Mobile Secondary Navigation Strip */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-[rgba(23,22,20,0.08)] px-4 flex items-center justify-between gap-2 text-[12px] text-[#5A554C] overflow-x-auto"
      >
        <Link
          href="/collection"
          className="min-h-[44px] px-2 inline-flex items-center hover:text-[#171614] whitespace-nowrap shrink-0"
        >
          {t('collection')}
        </Link>
        <Link
          href="/demand"
          className="min-h-[44px] px-2 inline-flex items-center hover:text-[#171614] whitespace-nowrap shrink-0"
        >
          {t('demand')}
        </Link>
        <Link
          href="/tracking"
          className="min-h-[44px] px-2 inline-flex items-center hover:text-[#171614] whitespace-nowrap shrink-0"
        >
          {t('tracking')}
        </Link>
        <Link
          href="/about"
          className="min-h-[44px] px-2 inline-flex items-center hover:text-[#171614] whitespace-nowrap shrink-0"
        >
          {t('about')}
        </Link>
      </nav>
    </header>
  );
}
