'use client';

import { useEffect, useMemo, useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { useStore } from './StoreProvider';
import { InstallButton } from './InstallButton';
import { MaatMark } from './MaatMark';
import { Money } from './Money';
import { listLiveProducts } from '@/lib/store-service';
import { SIX_DEPARTMENTS_CATALOG } from '@/lib/departments-catalog';
import { SUPPORTED_CURRENCIES, formatNumber } from '@/lib/currency';
import type { CurrencyCode, Locale, Product } from '@/types/maat';

const LEGACY_HOMEWARE_SLUGS = new Set([
  'siwa-limestone-vessel',
  'luxor-alabaster-lamp',
  'cairo-brass-tray',
  'akhmim-linen-throw',
  'fayoum-stoneware-bowl',
  'honed-travertine-dish',
]);

function LocaleSwitchLink({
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
  const [search, setSearch] = useState('');

  useEffect(() => {
    setSearch(window.location.search.replace(/^\?/, ''));
  }, [pathname]);

  const basePath = pathname || '/';
  const href = search ? `${basePath}?${search}` : basePath;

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

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const { currency, setCurrency, bagCount, settings } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogue, setCatalogue] = useState<Product[] | null>(null);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const otherLocale: Locale = locale === 'ar' ? 'en' : 'ar';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!searchOpen || catalogue !== null) return;
    setLoadingSearch(true);
    void listLiveProducts()
      .then((items) => {
        const fashion = items.filter(
          (p) =>
            !LEGACY_HOMEWARE_SLUGS.has(p.slug) &&
            !p.images.some((img) => img.startsWith('/edition/')) &&
            Number.isFinite(p.priceEgp) &&
            p.priceEgp > 0,
        );
        setCatalogue(fashion.length > 0 ? fashion : SIX_DEPARTMENTS_CATALOG);
      })
      .catch((err) => {
        console.error('Header search load failed:', err);
        setCatalogue(SIX_DEPARTMENTS_CATALOG);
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

  const navLinks = [
    { href: '/collection', label: t('collection') },
    { href: '/demand', label: t('demand') },
    { href: '/tracking', label: t('tracking') },
    { href: '/about', label: t('about') },
    { href: '/contact', label: t('contact') },
  ];

  const isNavActive = (href: string) =>
    pathname === href || (href !== '/' && pathname?.startsWith(`${href}/`));

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-green focus:text-ivory focus:text-[14px]"
      >
        {t('skipToContent')}
      </a>

      <header className="sticky top-0 w-full border-b border-gold bg-ivory z-30">
        <div className="w-full bg-green-deep text-ivory/90 text-[12px] py-1.5 px-3 text-center tracking-[0.02em]">
          <p className="mx-auto max-w-[1280px] truncate tabular-nums">
            {t('deliveryPromiseBar', {
              hour: formatNumber(settings.orderCutoffHourCairo ?? 15, locale),
            })}
          </p>
        </div>
        <div
          className={`mx-auto max-w-[1280px] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 maat-transition ${
            scrolled ? 'min-h-[56px]' : 'min-h-[68px]'
          }`}
        >
          {/* Mobile menu button on start edge (< md / 768px ONLY) + Brand mark */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label={drawerOpen ? t('menuClose') : t('menuOpen')}
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setDrawerOpen((v) => !v)}
              className="md:hidden min-h-[44px] min-w-[40px] inline-flex items-center justify-center text-green hover:text-gold maat-transition cursor-pointer focus-visible:outline-1 focus-visible:outline-gold"
            >
              {drawerOpen ? (
                <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>

            <Link
              href="/"
              className="min-h-[44px] inline-flex items-center shrink-0 focus-visible:outline-1 focus-visible:outline-gold"
            >
              <MaatMark locale={locale} size={scrolled ? 24 : 28} />
            </Link>
          </div>

          {/* Desktop primary nav — always visible in a row at >= 768px */}
          <nav
            aria-label={t('primaryAria')}
            className="hidden md:flex items-center md:gap-4 lg:gap-7 text-[14px]"
          >
            {navLinks.map((item) => {
              const active = isNavActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`min-h-[44px] inline-flex items-center whitespace-nowrap shrink-0 border-b maat-transition focus-visible:outline-1 focus-visible:outline-gold ${
                    active
                      ? 'text-gold border-gold'
                      : 'text-green border-transparent hover:text-gold'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Actions: mobile shows Bag; desktop shows Search, Language, Currency, Bag, Account, Install */}
          <div className="flex items-center gap-1 sm:gap-2.5 lg:gap-4 text-[14px] shrink-0">
            <button
              type="button"
              aria-label={searchOpen ? t('searchClose') : t('searchOpen')}
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((v) => !v)}
              className="hidden md:inline-flex min-h-[44px] min-w-[40px] items-center justify-center text-green hover:text-gold maat-transition cursor-pointer focus-visible:outline-1 focus-visible:outline-gold"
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
              className="hidden md:inline-flex min-h-[44px] px-1 items-center text-green hover:text-gold maat-transition whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-gold"
            />

            <label className="hidden md:inline-flex min-h-[44px] items-center">
              <span className="sr-only">{t('currencyLabel')}</span>
              <select
                aria-label={t('currencyLabel')}
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="min-h-[44px] bg-transparent text-green hover:text-gold maat-transition text-[14px] px-0.5 cursor-pointer focus-visible:outline-1 focus-visible:outline-gold tabular-nums tracking-[0.08em]"
              >
                {SUPPORTED_CURRENCIES.map((code) => (
                  <option key={code} value={code} className="bg-ivory text-ink">
                    {code}
                  </option>
                ))}
              </select>
            </label>

            <Link
              href="/bag"
              suppressHydrationWarning
              className={`min-h-[44px] px-1 inline-flex items-center whitespace-nowrap shrink-0 tabular-nums border-b maat-transition focus-visible:outline-1 focus-visible:outline-gold ${
                isNavActive('/bag')
                  ? 'text-gold border-gold'
                  : 'text-green border-transparent hover:text-gold'
              }`}
            >
              {t('bag')} ({formatNumber(bagCount, locale)})
            </Link>

            <Link
              href="/account"
              className={`hidden md:inline-flex min-h-[44px] px-1 items-center whitespace-nowrap shrink-0 border-b maat-transition focus-visible:outline-1 focus-visible:outline-gold ${
                isNavActive('/account')
                  ? 'text-gold border-gold'
                  : 'text-green border-transparent hover:text-gold'
              }`}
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
            className="hidden md:block border-t border-line bg-ivory px-6 lg:px-8 py-8"
          >
            <div className="mx-auto max-w-[960px] space-y-6">
              <div className="flex items-center gap-3 border-b border-line focus-within:border-gold pb-2 maat-transition">
                <Search className="w-4 h-4 text-muted" aria-hidden="true" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('searchOverlayPlaceholder')}
                  className="flex-1 bg-transparent text-[16px] text-ink placeholder:text-muted focus:outline-none"
                />
                <Link
                  href={
                    searchQuery.trim()
                      ? `/collection?q=${encodeURIComponent(searchQuery.trim())}`
                      : '/collection'
                  }
                  onClick={() => setSearchOpen(false)}
                  className="text-[14px] text-green border-b border-green hover:border-gold hover:text-gold maat-transition whitespace-nowrap"
                >
                  {t('allResults')}
                </Link>
              </div>

              {loadingSearch ? (
                <p className="text-[14px] text-muted">...</p>
              ) : quickMatches.length === 0 ? (
                <p className="text-[14px] text-muted">{t('noQuickMatches')}</p>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  {quickMatches.map((item) => (
                    <Link
                      key={item.id}
                      href={`/collection/${item.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="group block space-y-1 text-[14px] maat-transition"
                    >
                      <p className="font-display text-[18px] text-green truncate">
                        <span className="maat-product-name">
                          {item.title[locale]}
                        </span>
                      </p>
                      <p className="text-green whitespace-nowrap tabular-nums">
                        <Money amountEgp={item.priceEgp} />
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobile Drawer (< 768px only) */}
        {drawerOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label={t('mobileNavAria')}
            className="md:hidden border-t border-line bg-ivory px-4 py-5 flex flex-col gap-1 text-[16px] text-green"
          >
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={`min-h-[44px] flex items-center maat-transition focus-visible:outline-1 focus-visible:outline-gold ${
                  isNavActive(item.href) ? 'text-gold' : 'hover:text-gold'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/account"
              onClick={() => setDrawerOpen(false)}
              className={`min-h-[44px] flex items-center maat-transition focus-visible:outline-1 focus-visible:outline-gold ${
                isNavActive('/account') ? 'text-gold' : 'hover:text-gold'
              }`}
            >
              {t('account')}
            </Link>

            {/* Mobile Language & Currency inside Drawer */}
            <div className="border-t border-line mt-2 pt-3 flex items-center justify-between gap-4">
              <LocaleSwitchLink
                otherLocale={otherLocale}
                label={t('language')}
                onNavigate={() => setDrawerOpen(false)}
                className="min-h-[44px] inline-flex items-center text-green hover:text-gold maat-transition"
              />

              <label className="min-h-[44px] inline-flex items-center gap-2">
                <span className="text-[14px] text-muted">
                  {t('currencyLabel')}
                </span>
                <select
                  aria-label={t('currencyLabel')}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="min-h-[44px] maat-input px-1 cursor-pointer tabular-nums text-[14px] tracking-[0.08em]"
                >
                  {SUPPORTED_CURRENCIES.map((code) => (
                    <option key={code} value={code} className="bg-ivory text-ink">
                      {code}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="border-t border-line pt-2">
              <InstallButton
                locale={locale}
                className="w-full justify-start text-[15px]"
              />
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
