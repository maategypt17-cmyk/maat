'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { ResilientImage } from '@/components/ResilientImage';
import { Money } from '@/components/Money';
import {
  RateLimitExceededError,
  adminListAllProducts,
  listLiveProducts,
  submitNewsletterSubscription,
} from '@/lib/store-service';
import {
  DEPARTMENTS,
  SIX_DEPARTMENTS_CATALOG,
} from '@/lib/departments-catalog';
import { ADMIN_ALLOWLIST_EMAIL } from '@/lib/firebase';
import {
  calculatePromisedDeliveryDate,
  formatArrivalDate,
} from '@/lib/delivery';
import type { Product } from '@/types/maat';

const LEGACY_HOMEWARE_SLUGS = new Set([
  'siwa-limestone-vessel',
  'luxor-alabaster-lamp',
  'cairo-brass-tray',
  'akhmim-linen-throw',
  'fayoum-stoneware-bowl',
  'honed-travertine-dish',
]);

function filterFashionProducts(items: Product[]): Product[] {
  return items.filter(
    (p) =>
      !LEGACY_HOMEWARE_SLUGS.has(p.slug) &&
      !p.images.some((img) => img.startsWith('/edition/')) &&
      Number.isFinite(p.priceEgp) &&
      p.priceEgp > 0,
  );
}

export function HomeClient({
  initialProducts,
}: {
  initialProducts: Product[];
}) {
  const t = useTranslations('home');
  const { locale, destination, user, authReady } = useStore();
  const [products, setProducts] = useState<Product[]>(() => {
    const fashion = filterFashionProducts(initialProducts);
    return fashion.length > 0 ? fashion : SIX_DEPARTMENTS_CATALOG;
  });
  const [loadError, setLoadError] = useState(false);
  const [draftMode, setDraftMode] = useState(false);
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => {
    setToday(new Date());
  }, []);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterBusy, setNewsletterBusy] = useState(false);
  const [newsletterSaved, setNewsletterSaved] = useState(false);
  const [newsletterError, setNewsletterError] = useState('');

  const isAdmin =
    Boolean(user) &&
    user?.emailVerified === true &&
    user?.email?.toLowerCase() === ADMIN_ALLOWLIST_EMAIL.toLowerCase();

  const refreshLive = () => {
    setLoadError(false);
    return listLiveProducts()
      .then((items) => {
        const fashion = filterFashionProducts(items);
        setProducts(fashion.length > 0 ? fashion : SIX_DEPARTMENTS_CATALOG);
      })
      .catch((err) => {
        console.error('Home edition load failed:', err);
        setProducts(SIX_DEPARTMENTS_CATALOG);
      });
  };

  useEffect(() => {
    if (!authReady) return;
    const wantsPreview =
      typeof window !== 'undefined' &&
      (new URLSearchParams(window.location.search).get('preview') === 'drafts' ||
        localStorage.getItem('maat_preview_drafts') === '1' ||
        sessionStorage.getItem('maat_preview_drafts') === '1');
    if (wantsPreview && isAdmin) {
      setDraftMode(true);
      void adminListAllProducts()
        .then((items) => {
          const visible = filterFashionProducts(
            items.filter((p) => p.status !== 'archived'),
          );
          setProducts(visible.length > 0 ? visible : SIX_DEPARTMENTS_CATALOG);
        })
        .catch((err) => console.error('Admin draft preview failed:', err));
    } else {
      setDraftMode(false);
    }
  }, [authReady, isAdmin]);

  const featuredPieces = useMemo(
    () =>
      [...products]
        .sort((a, b) => (a.featuredRank ?? 999) - (b.featuredRank ?? 999))
        .slice(0, 3),
    [products],
  );

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletterEmail.trim())) {
      setNewsletterError(t('newsletterError'));
      return;
    }
    setNewsletterBusy(true);
    try {
      await submitNewsletterSubscription(newsletterEmail, locale);
      setNewsletterSaved(true);
      setNewsletterEmail('');
    } catch (err) {
      if (err instanceof RateLimitExceededError) {
        setNewsletterError(
          t('newsletterRateLimit', { seconds: err.retryAfterSeconds }),
        );
      } else {
        console.error('Newsletter signup failed:', err);
        setNewsletterError(t('newsletterError'));
      }
    } finally {
      setNewsletterBusy(false);
    }
  };

  return (
    <div className="w-full space-y-[72px] lg:space-y-[120px] pb-[72px] lg:pb-[120px]">
      {draftMode && (
        <div className="bg-green-deep text-ivory text-[14px] px-4 py-2.5 text-center border-b border-gold">
          {locale === 'ar'
            ? 'وضع معاينة المسودات (للمسؤول فقط)'
            : 'Draft preview mode (admin only)'}
        </div>
      )}

      {loadError ? (
        <section className="mx-auto max-w-[1280px] px-4 sm:px-8 py-20 space-y-5">
          <p role="alert" className="text-[16px] text-ink max-w-[60ch]">
            {t('loadError')}
          </p>
          <button
            type="button"
            onClick={() => void refreshLive()}
            className="h-12 px-8 maat-btn-primary text-[14px] cursor-pointer"
          >
            {t('retry')}
          </button>
        </section>
      ) : (
        /* FULL-BLEED ARCHED CAMPAIGN HERO */
        <section className="w-full pt-4 sm:pt-8">
          <div className="relative aspect-[3/4] sm:aspect-[4/3] lg:aspect-[16/9] max-h-[84vh] w-full bg-line/40 overflow-hidden maat-arch">
            <ResilientImage
              src="/fashion/hero-banner.jpg"
              alt={t('campaignTitle')}
              priority
              sizes="100vw"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-green-deep/55" />
            <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1280px] px-6 sm:px-10 pb-12 sm:pb-16 lg:pb-20">
              <div className="max-w-[60ch] space-y-5 text-ivory">
                <p
                  className={`text-[14px] text-gold ${
                    locale === 'en' ? 'uppercase tracking-[0.08em]' : ''
                  }`}
                >
                  {t('campaignKicker')}
                </p>
                <h1 className="font-display text-[36px] sm:text-[52px] lg:text-[68px] leading-[1.12] font-normal text-ivory text-balance">
                  {t('campaignTitle')}
                </h1>
                <p className="text-[16px] lg:text-[17px] leading-[1.9] text-ivory/90 max-w-[52ch]">
                  {t('campaignSubtitle')}
                </p>
                <div className="pt-3">
                  <Link
                    href="/collection"
                    className="inline-flex h-12 px-9 maat-btn-primary text-[14px] items-center"
                  >
                    {t('campaignCta')}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2-COLUMN MANIFESTO BLOCK */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-8 border-t border-line pt-[72px] lg:pt-[120px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <h2 className="font-display text-[28px] lg:text-[34px] leading-[1.25] font-normal text-green text-balance">
              {t('manifestoTitle')}
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-6 max-w-[60ch]">
            <p className="text-[16px] lg:text-[17px] leading-[1.9] text-ink">
              {t('manifestoBody')}
            </p>
            <p className="text-[14px] text-muted">{t('fastestMarkets')}</p>
            <Link
              href="/about"
              className="inline-block text-[14px] text-green border-b border-green pb-1 hover:text-gold hover:border-gold maat-transition"
            >
              {t('manifestoLink')}
            </Link>
          </div>
        </div>
      </section>

      {/* SIX DEPARTMENTS — ARCHED CATEGORY TILES */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-8 border-t border-line pt-[72px] lg:pt-[120px] space-y-12">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-[28px] lg:text-[34px] font-normal text-green">
            {locale === 'ar' ? 'تسوقي حسب القسم' : 'Shop by Department'}
          </h2>
          <Link
            href="/collection"
            className="text-[14px] text-green border-b border-green pb-0.5 hover:text-gold hover:border-gold maat-transition whitespace-nowrap shrink-0"
          >
            {t('viewCollection')}
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-6 sm:gap-x-10 gap-y-12">
          {DEPARTMENTS.map((dept) => (
            <Link
              key={dept.id}
              href={`/collection?category=${dept.id}`}
              className="group block space-y-4"
            >
              <div className="aspect-[3/4] w-full bg-line/40 overflow-hidden maat-arch">
                <ResilientImage
                  src={dept.image}
                  alt={locale === 'ar' ? dept.ar : dept.en}
                  sizes="(max-width: 1024px) 50vw, 33vw"
                  className="w-full h-full object-cover maat-transition group-hover:brightness-[1.04]"
                />
              </div>
              <div className="flex items-baseline justify-between gap-2 pt-1 border-b border-line pb-3">
                <h3 className="font-display text-[20px] font-normal text-green">
                  <span className="maat-product-name">
                    {locale === 'ar' ? dept.ar : dept.en}
                  </span>
                </h3>
                <span className="text-[14px] text-muted whitespace-nowrap shrink-0">
                  {locale === 'ar' ? '4 قطع' : '4 pieces'}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3 FEATURED PIECES — 3:4 BORDERLESS PRODUCT CARDS */}
      {featuredPieces.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-4 sm:px-8 border-t border-line pt-[72px] lg:pt-[120px] space-y-12">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-[28px] lg:text-[34px] font-normal text-green">
              {t('featuredTitle')}
            </h2>
            <Link
              href="/collection"
              className="text-[14px] text-green border-b border-green pb-0.5 hover:text-gold hover:border-gold maat-transition whitespace-nowrap shrink-0"
            >
              {t('viewCollection')}
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-14">
            {featuredPieces.map((item) => (
              <Link
                key={item.id}
                href={`/collection/${item.slug}`}
                className="group block space-y-4"
              >
                <div className="aspect-[3/4] w-full bg-line/40 overflow-hidden">
                  <ResilientImage
                    src={item.images[0]}
                    alt={item.title[locale]}
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="w-full h-full object-cover maat-transition group-hover:brightness-[1.04]"
                  />
                </div>
                <div className="space-y-1.5 pt-1">
                  <h3 className="font-display text-[18px] font-normal text-green">
                    <span className="maat-product-name">
                      {item.title[locale]}
                    </span>
                  </h3>
                  <p className="text-[15px] text-green whitespace-nowrap tabular-nums">
                    <Money amountEgp={item.priceEgp} />
                  </p>
                  <p className="text-[14px] text-muted min-h-[1.35rem]">
                    {today
                      ? t('arrivesBy', {
                          date: formatArrivalDate(
                            calculatePromisedDeliveryDate(
                              item.deliveryMinDays,
                              item.deliveryMaxDays,
                              destination,
                              today,
                            ),
                            locale,
                          ),
                        })
                      : '\u00A0'}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FULL-WIDTH DEEP GREEN PROMISE BAND */}
      <section className="w-full bg-green-deep text-ivory py-[72px] lg:py-[120px] border-t border-b border-gold/40">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="space-y-3 border-t border-gold/50 pt-6 max-w-[60ch]">
            <h2 className="font-display text-[24px] font-normal text-ivory">
              {t('trust.deliveryTitle')}
            </h2>
            <p className="text-[16px] leading-[1.9] text-ivory/80">
              {t('trust.deliveryBody')}
            </p>
          </div>
          <div className="space-y-3 border-t border-gold/50 pt-6 max-w-[60ch]">
            <h2 className="font-display text-[24px] font-normal text-ivory">
              {t('trust.codTitle')}
            </h2>
            <p className="text-[16px] leading-[1.9] text-ivory/80">
              {t('trust.codBody')}
            </p>
          </div>
          <div className="space-y-3 border-t border-gold/50 pt-6 max-w-[60ch]">
            <h2 className="font-display text-[24px] font-normal text-ivory">
              {t('trust.returnsTitle')}
            </h2>
            <p className="text-[16px] leading-[1.9] text-ivory/80">
              {t('trust.returnsBody')}
            </p>
          </div>
        </div>
      </section>

      {/* 2-IMAGE EDITORIAL BEAUTY SECTION */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-8 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 grid grid-cols-2 gap-4 sm:gap-8">
            <div className="aspect-[3/4] bg-line/40 overflow-hidden">
              <ResilientImage
                src="/fashion/skincare-1.jpg"
                alt={t('craftTitle')}
                sizes="(max-width: 1024px) 50vw, 30vw"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[3/4] bg-line/40 overflow-hidden mt-10">
              <ResilientImage
                src="/fashion/makeup-1.jpg"
                alt={t('heroEmptyAlt')}
                sizes="(max-width: 1024px) 50vw, 30vw"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6 max-w-[60ch]">
            <h2 className="font-display text-[28px] lg:text-[34px] leading-[1.25] font-normal text-green">
              {t('craftTitle')}
            </h2>
            <p className="text-[16px] lg:text-[17px] leading-[1.9] text-ink">
              {t('craftBody')}
            </p>
            <Link
              href="/about"
              className="inline-flex h-12 px-8 maat-btn-secondary text-[14px] items-center"
            >
              {t('craftCta')}
            </Link>
          </div>
        </div>
      </section>

      {/* NEWSLETTER SIGNUP */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-8 border-t border-line pt-[72px] lg:pt-[120px]">
        <div className="max-w-[60ch] space-y-5">
          <h2 className="font-display text-[28px] lg:text-[34px] font-normal text-green">
            {t('newsletterTitle')}
          </h2>
          <p className="text-[16px] leading-[1.9] text-muted">
            {t('newsletterBody')}
          </p>
          {newsletterSaved ? (
            <p className="text-[16px] text-green border-b border-gold pb-2 inline-block">
              {t('newsletterSaved')}
            </p>
          ) : (
            <form
              onSubmit={handleNewsletter}
              className="flex flex-col sm:flex-row gap-4 pt-2"
            >
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder={t('newsletterPlaceholder')}
                className="flex-1 h-12 px-1 maat-input text-[16px]"
              />
              <button
                type="submit"
                disabled={newsletterBusy}
                className="h-12 px-9 maat-btn-primary text-[14px] cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {t('newsletterSubmit')}
              </button>
            </form>
          )}
          {newsletterError && (
            <p
              role="alert"
              className="text-[14px] text-ink border-b border-gold pb-1 inline-block"
            >
              {newsletterError}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
