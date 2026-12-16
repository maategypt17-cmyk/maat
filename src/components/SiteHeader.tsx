'use client';

import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { useStore } from './StoreProvider';
import { InstallButton } from './InstallButton';
import { SUPPORTED_CURRENCIES, formatNumber } from '@/lib/currency';
import type { CurrencyCode, Locale } from '@/types/maat';

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = useTranslations('nav');
  const tBrand = useTranslations('brand');
  const pathname = usePathname();
  const { currency, setCurrency, bagCount } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const otherLocale: Locale = locale === 'ar' ? 'en' : 'ar';

  return (
    <header className="w-full border-b border-[rgba(23,22,20,0.14)] bg-[#F6F2EA]">
      <div className="mx-auto max-w-[1280px] min-h-14 px-2.5 sm:px-6 lg:px-8 flex items-center justify-between gap-1 sm:gap-3">
        <Link
          href="/"
          className="min-h-[44px] inline-flex items-center text-[13px] md:text-[14px] lg:text-base font-normal tracking-[0.1em] md:tracking-[0.14em] lg:tracking-[0.22em] text-[#171614] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#785A32]"
        >
          {tBrand('wordmark')}
        </Link>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center md:gap-4 lg:gap-7 text-[13px] text-[#171614]"
        >
          <Link
            href="/collection"
            className="min-h-[44px] inline-flex items-center hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#785A32]"
          >
            {t('collection')}
          </Link>
          <Link
            href="/demand"
            className="min-h-[44px] inline-flex items-center hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#785A32]"
          >
            {t('demand')}
          </Link>
          <Link
            href="/tracking"
            className="min-h-[44px] inline-flex items-center hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#785A32]"
          >
            {t('tracking')}
          </Link>
          <Link
            href="/about"
            className="min-h-[44px] inline-flex items-center hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#785A32]"
          >
            {t('about')}
          </Link>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2.5 lg:gap-4 text-[13px] shrink-0">
          <Link
            href={pathname || '/'}
            locale={otherLocale}
            className="min-h-[44px] px-1 inline-flex items-center text-[#171614] hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#785A32]"
          >
            {t('language')}
          </Link>

          <label className="min-h-[44px] inline-flex items-center">
            <span className="sr-only">{t('currencyLabel')}</span>
            <select
              aria-label={t('currencyLabel')}
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="min-h-[44px] bg-transparent text-[#171614] text-[13px] px-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#785A32] tabular-nums"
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
            className="min-h-[44px] px-1 inline-flex items-center text-[#171614] hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-2 focus-visible:outline-[#785A32]"
          >
            {t('bag')} ({formatNumber(bagCount, locale)})
          </Link>

          <Link
            href="/account"
            className="min-h-[44px] px-1 inline-flex items-center text-[#171614] hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#785A32]"
          >
            {t('account')}
          </Link>

          {/* Desktop Install button next to the bag */}
          <div className="hidden md:inline-flex items-center">
            <InstallButton locale={locale} className="px-1.5" />
          </div>

          {/* Mobile Drawer toggle */}
          <button
            type="button"
            aria-label={drawerOpen ? t('menuClose') : t('menuOpen')}
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setDrawerOpen((v) => !v)}
            className="md:hidden min-h-[44px] min-w-[40px] inline-flex items-center justify-center text-[#171614] hover:text-[#785A32] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#785A32]"
          >
            {drawerOpen ? (
              <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[rgba(23,22,20,0.14)] bg-[#F6F2EA] px-4 py-3 flex flex-col gap-1 text-[14px] text-[#171614]"
        >
          <Link
            href="/collection"
            onClick={() => setDrawerOpen(false)}
            className="min-h-[44px] flex items-center hover:text-[#785A32] focus-visible:outline-2 focus-visible:outline-[#785A32]"
          >
            {t('collection')}
          </Link>
          <Link
            href="/demand"
            onClick={() => setDrawerOpen(false)}
            className="min-h-[44px] flex items-center hover:text-[#785A32] focus-visible:outline-2 focus-visible:outline-[#785A32]"
          >
            {t('demand')}
          </Link>
          <Link
            href="/tracking"
            onClick={() => setDrawerOpen(false)}
            className="min-h-[44px] flex items-center hover:text-[#785A32] focus-visible:outline-2 focus-visible:outline-[#785A32]"
          >
            {t('tracking')}
          </Link>
          <Link
            href="/about"
            onClick={() => setDrawerOpen(false)}
            className="min-h-[44px] flex items-center hover:text-[#785A32] focus-visible:outline-2 focus-visible:outline-[#785A32]"
          >
            {t('about')}
          </Link>
          <Link
            href="/account"
            onClick={() => setDrawerOpen(false)}
            className="min-h-[44px] flex items-center hover:text-[#785A32] focus-visible:outline-2 focus-visible:outline-[#785A32]"
          >
            {t('account')}
          </Link>
          <div className="border-t border-[rgba(23,22,20,0.1)] pt-1">
            <InstallButton
              locale={locale}
              className="w-full justify-start text-[14px]"
            />
          </div>
        </nav>
      )}
    </header>
  );
}
