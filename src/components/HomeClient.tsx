'use client';

import { useEffect, useState } from 'react';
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
import { ADMIN_ALLOWLIST_EMAIL } from '@/lib/firebase';
import {
  calculatePromisedDeliveryDate,
  formatArrivalDate,
} from '@/lib/delivery';
import type { Product } from '@/types/maat';

export function HomeClient({
  initialProducts,
}: {
  initialProducts: Product[];
}) {
  const t = useTranslations('home');
  const { locale, destination, user, authReady } = useStore();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loadError, setLoadError] = useState(false);
  const [draftMode, setDraftMode] = useState(false);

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
        setProducts(items);
      })
      .catch((err) => {
        console.error('Home edition load failed:', err);
        if (products.length === 0) setLoadError(true);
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
        .then((items) => setProducts(items.filter((p) => p.status !== 'archived')))
        .catch((err) => console.error('Admin draft preview failed:', err));
    } else {
      setDraftMode(false);
      if (initialProducts.length === 0) {
        void refreshLive();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isAdmin]);

  const featuredObjects = [...products]
    .sort((a, b) => (a.featuredRank ?? 999) - (b.featuredRank ?? 999))
    .slice(0, 3);

  const heroImage =
    featuredObjects[0]?.images[0] || '/images/atelier-plinth.jpg';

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
    <div className="w-full space-y-14 lg:space-y-24 pb-16">
      {draftMode && (
        <div className="bg-[#171614] text-[#F6F2EA] text-[12px] px-4 py-2 text-center">
          {locale === 'ar'
            ? 'وضع معاينة المسودات (للمسؤول فقط)'
            : 'Draft preview mode (admin only)'}
        </div>
      )}

      {loadError ? (
        <section className="mx-auto max-w-[1280px] px-4 sm:px-8 py-16 space-y-4">
          <p role="alert" className="text-[15px] text-[#5A554C]">
            {t('loadError')}
          </p>
          <button
            type="button"
            onClick={() => void refreshLive()}
            className="h-11 px-6 bg-[#171614] text-[#F6F2EA] text-[14px] cursor-pointer"
          >
            {t('retry')}
          </button>
        </section>
      ) : products.length === 0 ? (
        <section
          aria-label="Empty Catalogue"
          className="mx-auto max-w-[1280px] sm:px-8 sm:pt-10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-16 items-center">
            <div className="lg:col-span-7 w-full">
              <div className="aspect-[4/5] lg:aspect-[16/10] w-full bg-[#EFEAE0] overflow-hidden">
                <ResilientImage
                  src="/images/atelier-plinth.jpg"
                  alt={t('heroEmptyAlt')}
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-5 px-4 sm:px-0 py-10 lg:py-0 space-y-6">
              <div className="space-y-4">
                <h1 className="font-display text-[32px] sm:text-[42px] leading-[1.2] font-normal text-[#171614] text-balance">
                  {t('emptyTitle')}
                </h1>
                <p className="text-[15px] leading-[1.7] text-[#5A554C] max-w-[44ch]">
                  {t('emptyBody')}
                </p>
              </div>

              <div className="pt-2">
                <Link
                  href="/demand"
                  className="w-full h-[52px] bg-[#171614] text-[#F6F2EA] text-[15px] flex items-center justify-center maat-transition hover:opacity-90"
                >
                  {t('emptyDemandCta')}
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : (
        /* EDITORIAL FULL-BLEED CAMPAIGN HERO */
        <section className="relative w-full">
          <div className="relative aspect-[4/5] lg:aspect-[16/9] max-h-[82vh] w-full bg-[#EFEAE0] overflow-hidden">
            <ResilientImage
              src={heroImage}
              alt={t('campaignTitle')}
              priority
              sizes="100vw"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#171614]/75 via-[#171614]/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1280px] px-4 sm:px-8 pb-10 sm:pb-16">
              <div className="max-w-xl space-y-4 text-[#F6F2EA]">
                <p className="text-[12px] tracking-[0.18em] text-[#EFEAE0]">
                  {t('campaignKicker')}
                </p>
                <h1 className="font-display text-[32px] sm:text-[42px] leading-[1.18] font-normal text-balance">
                  {t('campaignTitle')}
                </h1>
                <p className="text-[15px] leading-[1.7] text-[#EFEAE0]">
                  {t('campaignSubtitle')}
                </p>
                <div className="pt-2">
                  <Link
                    href="/collection"
                    className="inline-flex h-12 px-8 bg-[#F6F2EA] text-[#171614] text-[14px] items-center hover:bg-[#EFEAE0] maat-transition"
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
      <section className="mx-auto max-w-[1280px] px-4 sm:px-8 border-t border-[rgba(23,22,20,0.14)] pt-14 lg:pt-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <h2 className="font-display text-[32px] lg:text-[42px] leading-[1.2] font-normal text-[#171614]">
              {t('manifestoTitle')}
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-5 max-w-[58ch]">
            <p className="text-[15px] leading-[1.7] text-[#5A554C]">
              {t('manifestoBody')}
            </p>
            <p className="text-[13px] text-[#785A32]">
              {t('fastestMarkets')}
            </p>
            <Link
              href="/about"
              className="inline-block text-[14px] text-[#171614] border-b border-[#785A32] pb-1 hover:text-[#785A32]"
            >
              {t('manifestoLink')}
            </Link>
          </div>
        </div>
      </section>

      {/* 3 FEATURED OBJECTS BY FEATURED RANK */}
      {featuredObjects.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-4 sm:px-8 border-t border-[rgba(23,22,20,0.14)] pt-14 lg:pt-20 space-y-10">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-[32px] font-normal text-[#171614]">
              {t('featuredTitle')}
            </h2>
            <Link
              href="/collection"
              className="text-[14px] text-[#785A32] border-b border-[#785A32] pb-0.5 hover:text-[#171614]"
            >
              {t('viewCollection')}
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-12">
            {featuredObjects.map((item) => (
              <Link
                key={item.id}
                href={`/collection/${item.slug}`}
                className="group block space-y-3"
              >
                <div className="aspect-[4/5] w-full bg-[#EFEAE0] overflow-hidden">
                  <ResilientImage
                    src={item.images[0]}
                    alt={item.title[locale]}
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="w-full h-full object-cover maat-transition group-hover:opacity-95"
                  />
                </div>
                <div className="space-y-1 pt-1">
                  <h3 className="text-[17px] font-normal text-[#171614]">
                    {item.title[locale]}
                  </h3>
                  <p className="text-[15px] font-semibold text-[#171614] tabular-nums">
                    <Money amountEgp={item.priceEgp} />
                  </p>
                  <p
                    className="text-[13px] text-[#785A32]"
                    suppressHydrationWarning
                  >
                    {t('arrivesBy', {
                      date: formatArrivalDate(
                        calculatePromisedDeliveryDate(
                          item.deliveryMinDays,
                          item.deliveryMaxDays,
                          destination,
                        ),
                        locale,
                      ),
                    })}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FULL-WIDTH INK #171614 3-COLUMN PROMISE BAND */}
      <section className="w-full bg-[#171614] text-[#F6F2EA] py-14 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-2.5 border-t border-[rgba(246,242,234,0.2)] pt-5">
            <h2 className="font-display text-[22px] font-normal text-[#F6F2EA]">
              {t('trust.deliveryTitle')}
            </h2>
            <p className="text-[15px] leading-[1.7] text-[#EFEAE0]/85">
              {t('trust.deliveryBody')}
            </p>
          </div>
          <div className="space-y-2.5 border-t border-[rgba(246,242,234,0.2)] pt-5">
            <h2 className="font-display text-[22px] font-normal text-[#F6F2EA]">
              {t('trust.codTitle')}
            </h2>
            <p className="text-[15px] leading-[1.7] text-[#EFEAE0]/85">
              {t('trust.codBody')}
            </p>
          </div>
          <div className="space-y-2.5 border-t border-[rgba(246,242,234,0.2)] pt-5">
            <h2 className="font-display text-[22px] font-normal text-[#F6F2EA]">
              {t('trust.returnsTitle')}
            </h2>
            <p className="text-[15px] leading-[1.7] text-[#EFEAE0]/85">
              {t('trust.returnsBody')}
            </p>
          </div>
        </div>
      </section>

      {/* 2-IMAGE MATERIALITY / CRAFT SECTION */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-8 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 grid grid-cols-2 gap-4 sm:gap-6">
            <div className="aspect-[4/5] bg-[#EFEAE0] overflow-hidden">
              <ResilientImage
                src="/images/sand-study.jpg"
                alt={t('craftTitle')}
                sizes="(max-width: 1024px) 50vw, 30vw"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/5] bg-[#EFEAE0] overflow-hidden mt-8">
              <ResilientImage
                src="/images/atelier-plinth.jpg"
                alt={t('heroEmptyAlt')}
                sizes="(max-width: 1024px) 50vw, 30vw"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <h2 className="font-display text-[32px] leading-[1.2] font-normal text-[#171614]">
              {t('craftTitle')}
            </h2>
            <p className="text-[15px] leading-[1.7] text-[#5A554C]">
              {t('craftBody')}
            </p>
            <Link
              href="/about"
              className="inline-flex h-12 px-7 border border-[#171614] text-[#171614] text-[14px] items-center hover:bg-[#171614] hover:text-[#F6F2EA] maat-transition"
            >
              {t('craftCta')}
            </Link>
          </div>
        </div>
      </section>

      {/* NEWSLETTER SIGNUP (WRITES TO FIRESTORE `newsletter`) */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-8 border-t border-[rgba(23,22,20,0.14)] pt-14 lg:pt-20">
        <div className="max-w-xl space-y-4">
          <h2 className="font-display text-[28px] font-normal text-[#171614]">
            {t('newsletterTitle')}
          </h2>
          <p className="text-[15px] leading-[1.7] text-[#5A554C]">
            {t('newsletterBody')}
          </p>
          {newsletterSaved ? (
            <p className="text-[14px] text-[#785A32]">{t('newsletterSaved')}</p>
          ) : (
            <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-3 pt-2">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder={t('newsletterPlaceholder')}
                className="flex-1 h-12 px-4 bg-transparent border border-[rgba(23,22,20,0.24)] text-[14px] text-[#171614]"
              />
              <button
                type="submit"
                disabled={newsletterBusy}
                className="h-12 px-7 bg-[#171614] text-[#F6F2EA] text-[14px] cursor-pointer disabled:opacity-50"
              >
                {t('newsletterSubmit')}
              </button>
            </form>
          )}
          {newsletterError && (
            <p role="alert" className="text-[13px] text-[#8B2E2E]">
              {newsletterError}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
