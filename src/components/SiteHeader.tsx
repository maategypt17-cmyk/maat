'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Menu, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { useStore } from './StoreProvider';
import { InstallButton } from './InstallButton';
import { MaatMark } from './MaatMark';
import { Money } from './Money';
import { listLiveProducts } from '@/lib/store-service';
import { SUPPORTED_CURRENCIES, formatNumber } from '@/lib/currency';
import type { CurrencyCode, Locale, Product } from '@/types/maat';

function LocaleSwitchLinkInner({
  otherLocale,
  label,
  onNavigate,
  className,
}: {
  otherLocale: Locale;
  label: string;
  onNavigate?: () => void;
  className?: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const href = query ? `${pathname || '/'}?${query}` : pathname || '/';

  return (
    <Link
      href={href}
      locale={otherLocale}
      onClick={onNavigate}
      className={className}
    >
      {label}
    </Link>
  );
}

function LocaleSwitchLink(props: {
  otherLocale: Locale;
  label: string;
  onNavigate?: () => void;
  className?: string;
}) {
  const pathname = usePathname();
  return (
    <Suspense
      fallback={
        <Link
          href={pathname || '/'}
          locale={props.otherLocale}
          onClick={props.onNavigate}
          className={props.className}
        >
          {props.label}
        </Link>
      }
    >
      <LocaleSwitchLinkInner {...props} />
    </Suspense>
  );
}

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = useTranslations('nav');
  const { currency, setCurrency, bagCount } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogue, setCatalogue] = useState<Product[] | null>(null);
  const [loadingSearch, setLoadingSearch] = useState(false);

  const otherLocale: Locale = locale === 'ar' ? 'en' : 'ar';

  useEffect(() => {
    if (!searchOpen || catalogue !== null) return;
    setLoadingSearch(true);
    void listLiveProducts()
      .then((items) => setCatalogue(items))
      .catch((err) => {
        console.error('Header search load failed:', err);
        setCatalogue([]);
      })
      .finally(() => setLoadingSearch(false));
  }, [searchOpen, catalogue]);

  const quickMatches = useMemo(() => {
    if (!catalogue) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return catalogue.slice(0, 4);
    return catalogue
      .filter((p) => {
        const hay = [
          p.title.ar,
          p.title.en,
          p.category,
          p.material?.ar ?? '',
          p.material?.en ?? '',
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 5);
  }, [catalogue, searchQuery]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#171614] focus:text-[#F6F2EA] focus:text-[13px]"
      >
        {t('skipToContent')}
      </a>

      <header className="w-full border-b border-[rgba(23,22,20,0.14)] bg-[#F6F2EA] relative z-30">
        <div className="mx-auto max-w-[1280px] min-h-14 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-3">
          {/* Mobile menu button on start edge (< md) + Brand mark */}
          <div className="flex items-center gap-2">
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

            <Link
              href="/"
              className="min-h-[44px] inline-flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-[#785A32]"
            >
              <MaatMark locale={locale} size={28} />
            </Link>
          </div>

          {/* Desktop primary nav */}
          <nav
            aria-label={t('primaryAria')}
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

          {/* Actions: mobile shows only Bag; desktop shows Search, Language, Currency, Bag, Account, Install */}
          <div className="flex items-center gap-1 sm:gap-2.5 lg:gap-4 text-[13px] shrink-0">
            <button
              type="button"
              aria-label={searchOpen ? t('searchClose') : t('searchOpen')}
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((v) => !v)}
              className="hidden md:inline-flex min-h-[44px] min-w-[40px] items-center justify-center text-[#171614] hover:text-[#785A32] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#785A32]"
            >
              {searchOpen ? (
                <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Search className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>

            <LocaleSwitchLink
              otherLocale={otherLocale}
              label={t('language')}
              className="hidden md:inline-flex min-h-[44px] px-1 items-center text-[#171614] hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#785A32]"
            />

            <label className="hidden md:inline-flex min-h-[44px] items-center">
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
              suppressHydrationWarning
              className="min-h-[44px] px-1 inline-flex items-center text-[#171614] hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-2 focus-visible:outline-[#785A32]"
            >
              {t('bag')} ({formatNumber(bagCount, locale)})
            </Link>

            <Link
              href="/account"
              className="hidden md:inline-flex min-h-[44px] px-1 items-center text-[#171614] hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#785A32]"
            >
              {t('account')}
            </Link>

            <div className="hidden md:inline-flex items-center">
              <InstallButton locale={locale} className="px-1.5" />
            </div>
          </div>
        </div>

        {/* Desktop Search Overlay */}
        {searchOpen && (
          <div
            role="search"
            className="hidden md:block border-t border-[rgba(23,22,20,0.14)] bg-[#F6F2EA] px-6 lg:px-8 py-6"
          >
            <div className="mx-auto max-w-[960px] space-y-5">
              <div className="flex items-center gap-3 border-b border-[#785A32] pb-2">
                <Search className="w-4 h-4 text-[#5A554C]" aria-hidden="true" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('searchOverlayPlaceholder')}
                  className="flex-1 bg-transparent text-[15px] text-[#171614] focus:outline-none"
                />
                <Link
                  href={
                    searchQuery.trim()
                      ? `/collection?q=${encodeURIComponent(searchQuery.trim())}`
                      : '/collection'
                  }
                  onClick={() => setSearchOpen(false)}
                  className="text-[13px] text-[#785A32] underline whitespace-nowrap"
                >
                  {t('allResults')}
                </Link>
              </div>

              {loadingSearch ? (
                <p className="text-[13px] text-[#5A554C]">...</p>
              ) : quickMatches.length === 0 ? (
                <p className="text-[13px] text-[#5A554C]">
                  {t('noQuickMatches')}
                </p>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                  {quickMatches.map((item) => (
                    <Link
                      key={item.id}
                      href={`/collection/${item.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="block space-y-1 text-[13px] hover:text-[#785A32]"
                    >
                      <p className="text-[#171614] truncate">
                        {item.title[locale]}
                      </p>
                      <p className="text-[#5A554C] tabular-nums">
                        <Money amountEgp={item.priceEgp} />
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobile Drawer */}
        {drawerOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label={t('mobileNavAria')}
            className="md:hidden border-t border-[rgba(23,22,20,0.14)] bg-[#F6F2EA] px-4 py-4 flex flex-col gap-1.5 text-[14px] text-[#171614]"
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

            {/* Mobile Language & Currency inside Drawer */}
            <div className="border-t border-[rgba(23,22,20,0.12)] mt-1 pt-2 flex items-center justify-between gap-4">
              <LocaleSwitchLink
                otherLocale={otherLocale}
                label={t('language')}
                onNavigate={() => setDrawerOpen(false)}
                className="min-h-[44px] inline-flex items-center text-[#171614] hover:text-[#785A32]"
              />

              <label className="min-h-[44px] inline-flex items-center gap-2">
                <span className="text-[12px] text-[#5A554C]">
                  {t('currencyLabel')}
                </span>
                <select
                  aria-label={t('currencyLabel')}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="min-h-[44px] bg-transparent text-[#171614] text-[13px] px-1 cursor-pointer tabular-nums border-b border-[rgba(23,22,20,0.22)]"
                >
                  {SUPPORTED_CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="border-t border-[rgba(23,22,20,0.1)] pt-1">
              <InstallButton
                locale={locale}
                className="w-full justify-start text-[14px]"
              />
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
