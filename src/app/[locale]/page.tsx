'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { ResilientImage } from '@/components/ResilientImage';
import { listLiveProducts } from '@/lib/store-service';
import { formatMoney } from '@/lib/currency';
import {
  calculatePromisedDeliveryDate,
  formatArrivalDate,
} from '@/lib/delivery';
import type { Product } from '@/types/maat';

export default function HomePage() {
  const t = useTranslations('home');
  const { locale, currency, rates, destination, addToCart } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listLiveProducts()
      .then((items) => {
        if (active) setProducts(items);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const heroProduct = products[0] ?? null;
  const bestSellers = products.slice(1, 7);
  const newArrivals = [...products]
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
    .slice(0, 3);
  const categories = Array.from(
    new Set(products.map((p) => p.category).filter(Boolean)),
  );

  const handleHeroAdd = (product: Product) => {
    const firstVariant = product.variants[0] ?? {
      id: 'default',
      labelAr: 'قياسي',
      labelEn: 'Standard',
      size: 'Standard',
      color: 'Natural',
      stock: 10,
      sku: product.slug,
    };
    addToCart({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      image: product.images[0] ?? '',
      variantId: firstVariant.id,
      variantLabel: {
        ar: firstVariant.labelAr,
        en: firstVariant.labelEn,
      },
      qty: 1,
      unitPrice: product.priceEgp,
      deliveryMinDays: product.deliveryMinDays,
      deliveryMaxDays: product.deliveryMaxDays,
      maxStock: Math.max(1, firstVariant.stock || 10),
    });
    setAddedId(product.id);
    window.setTimeout(() => setAddedId(null), 1800);
  };

  return (
    <div className="w-full">
      {/* First Screen: Hero Object or Honest Empty State */}
      {loading ? (
        <section className="mx-auto max-w-[1280px] px-0 sm:px-8 py-4 sm:py-12">
          <div className="aspect-[4/5] sm:aspect-[16/9] w-full bg-[#EFEAE0]" />
        </section>
      ) : heroProduct ? (
        <section className="mx-auto max-w-[1280px] sm:px-8 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-16 items-center">
            <div className="lg:col-span-7 w-full">
              <Link href={`/product/${heroProduct.slug}`} className="block">
                <div className="aspect-[4/5] w-full bg-[#F6F2EA] overflow-hidden">
                  <ResilientImage
                    src={heroProduct.images[0]}
                    alt={heroProduct.title[locale]}
                    priority
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    className="w-full h-full object-cover"
                  />
                </div>
              </Link>
            </div>

            <div className="lg:col-span-5 px-4 sm:px-0 pt-6 pb-10 lg:py-0 space-y-5">
              <p className="text-[12px] tracking-[0.18em] text-[#785A32]">
                {t('heroKicker')}
              </p>
              <Link
                href={`/product/${heroProduct.slug}`}
                className="block space-y-3"
              >
                <h1 className="font-display text-[28px] sm:text-[36px] leading-[1.22] font-normal text-[#171614] text-balance">
                  {heroProduct.title[locale]}
                </h1>
                <p className="text-[20px] font-semibold text-[#171614] tabular-nums">
                  {formatMoney(heroProduct.priceEgp, currency, locale, rates)}
                </p>
              </Link>

              <p className="text-[15px] text-[#785A32]">
                {t('arrivesBy', {
                  date: formatArrivalDate(
                    calculatePromisedDeliveryDate(
                      heroProduct.deliveryMinDays,
                      heroProduct.deliveryMaxDays,
                      destination,
                    ),
                    locale,
                  ),
                })}
              </p>

              <button
                type="button"
                onClick={() => handleHeroAdd(heroProduct)}
                className="w-full h-[52px] bg-[#171614] text-[#F6F2EA] text-[15px] font-normal maat-transition hover:opacity-90 cursor-pointer"
              >
                {addedId === heroProduct.id ? t('addedToBag') : t('addToBag')}
              </button>

              <p className="text-[13px] text-[#5A554C] leading-relaxed">
                {t('secondaryNote')}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section
          aria-label="Empty Catalogue"
          className="mx-auto max-w-[1280px] sm:px-8 sm:py-16"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-16 items-center">
            <div className="lg:col-span-7 w-full">
              <div className="aspect-[4/5] lg:aspect-[4/3] w-full bg-[#EFEAE0] overflow-hidden">
                <ResilientImage
                  src="/images/atelier-plinth.jpg"
                  alt={t('emptyTitle')}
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
                <p className="text-[15px] leading-[1.75] text-[#5A554C] max-w-[44ch]">
                  {t('emptyBody')}
                </p>
              </div>

              <div className="space-y-3 pt-2">
                <Link
                  href="/demand"
                  className="w-full h-[52px] bg-[#171614] text-[#F6F2EA] text-[15px] flex items-center justify-center maat-transition hover:opacity-90"
                >
                  {t('emptyDemandCta')}
                </Link>
                <a
                  href="/admin"
                  className="w-full h-[52px] border border-[rgba(23,22,20,0.22)] text-[#171614] text-[14px] flex items-center justify-center maat-transition hover:border-[#171614]"
                >
                  {t('emptyAdminCta')}
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Curated Collections */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-4 sm:px-8 py-16 border-t border-[rgba(23,22,20,0.14)]">
          <div className="flex items-baseline justify-between mb-8">
            <h2 className="font-display text-[24px] font-normal text-[#171614]">
              {t('collectionsTitle')}
            </h2>
            <Link
              href="/collection"
              className="text-[13px] text-[#785A32] hover:underline"
            >
              {t('viewCollection')}
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat) => (
              <Link
                key={cat}
                href={`/collection?category=${encodeURIComponent(cat)}`}
                className="border-t border-b border-[rgba(23,22,20,0.14)] py-6 flex items-center justify-between maat-transition hover:border-[#171614]"
              >
                <span className="text-[16px] text-[#171614]">{cat}</span>
                <span className="text-[13px] text-[#5A554C]">
                  {t('viewCollection')}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-4 sm:px-8 py-16 border-t border-[rgba(23,22,20,0.14)]">
          <div className="flex items-baseline justify-between mb-10">
            <h2 className="font-display text-[24px] font-normal text-[#171614]">
              {t('newArrivalsTitle')}
            </h2>
            <Link
              href="/collection"
              className="text-[13px] text-[#785A32] hover:underline"
            >
              {t('viewCollection')}
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {newArrivals.map((item) => (
              <Link
                key={`arr-${item.id}`}
                href={`/product/${item.slug}`}
                className="group block space-y-3"
              >
                <div className="aspect-[4/5] w-full bg-[#EFEAE0] overflow-hidden">
                  <ResilientImage
                    src={item.images[0]}
                    alt={item.title[locale]}
                    className="w-full h-full object-cover maat-transition group-hover:opacity-95"
                  />
                </div>
                <div className="space-y-1 pt-1">
                  <h3 className="text-[17px] font-normal text-[#171614]">
                    {item.title[locale]}
                  </h3>
                  <p className="text-[15px] font-semibold text-[#171614] tabular-nums">
                    {formatMoney(item.priceEgp, currency, locale, rates)}
                  </p>
                  <p className="text-[13px] text-[#785A32]">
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

      {/* Best Sellers / Selected Objects */}
      {bestSellers.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-4 sm:px-8 py-16 border-t border-[rgba(23,22,20,0.14)]">
          <h2 className="font-display text-[24px] font-normal text-[#171614] mb-10">
            {t('bestSellersTitle')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14">
            {bestSellers.map((item) => (
              <Link
                key={item.id}
                href={`/product/${item.slug}`}
                className="group block space-y-3"
              >
                <div className="aspect-[4/5] w-full bg-[#EFEAE0] overflow-hidden">
                  <ResilientImage
                    src={item.images[0]}
                    alt={item.title[locale]}
                    className="w-full h-full object-cover maat-transition group-hover:opacity-95"
                  />
                </div>
                <div className="space-y-1 pt-1">
                  <h3 className="text-[17px] font-normal text-[#171614]">
                    {item.title[locale]}
                  </h3>
                  <p className="text-[15px] font-semibold text-[#171614] tabular-nums">
                    {formatMoney(item.priceEgp, currency, locale, rates)}
                  </p>
                  <p className="text-[13px] text-[#785A32]">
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

      {/* Brand Story & Shortest-Shipping-First Market Order */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-8 py-16 border-t border-[rgba(23,22,20,0.14)]">
        <div className="max-w-2xl space-y-4">
          <h2 className="font-display text-[26px] font-normal text-[#171614]">
            {t('storyTitle')}
          </h2>
          <p className="text-[15px] leading-[1.85] text-[#5A554C]">
            {t('storyBody')}
          </p>
          <p className="text-[13px] text-[#785A32]">{t('fastestMarkets')}</p>
        </div>
      </section>

      {/* Shipping & Returns Trust Bar */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-8 py-14 border-t border-[rgba(23,22,20,0.14)]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-2">
            <h2 className="text-[15px] font-normal text-[#171614]">
              {t('trust.deliveryTitle')}
            </h2>
            <p className="text-[13px] leading-[1.7] text-[#5A554C]">
              {t('trust.deliveryBody')}
            </p>
          </div>
          <div className="space-y-2">
            <h2 className="text-[15px] font-normal text-[#171614]">
              {t('trust.codTitle')}
            </h2>
            <p className="text-[13px] leading-[1.7] text-[#5A554C]">
              {t('trust.codBody')}
            </p>
          </div>
          <div className="space-y-2">
            <h2 className="text-[15px] font-normal text-[#171614]">
              {t('trust.returnsTitle')}
            </h2>
            <p className="text-[13px] leading-[1.7] text-[#5A554C]">
              {t('trust.returnsBody')}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
