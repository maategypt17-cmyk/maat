'use client';

import { use, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { ResilientImage } from '@/components/ResilientImage';
import { getLiveProductBySlug, listLiveProducts } from '@/lib/store-service';
import { formatMoney, formatNumber } from '@/lib/currency';
import {
  SHORTEST_MARKETS_FIRST,
  calculateDeliveryWindowDays,
  calculatePromisedDeliveryDate,
  calculateShippingEgp,
  formatArrivalDate,
  formatFullDate,
} from '@/lib/delivery';
import type { DestinationCountry, Product } from '@/types/maat';

export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const t = useTranslations('product');
  const tHome = useTranslations('home');
  const tDest = useTranslations('destinations');
  const { locale, currency, rates, destination, setDestination, addToCart } =
    useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [qty, setQty] = useState<number>(1);
  const [added, setAdded] = useState(false);
  const [zoomImageSrc, setZoomImageSrc] = useState<string | null>(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const decodedSlug = decodeURIComponent(slug);
    Promise.all([getLiveProductBySlug(decodedSlug), listLiveProducts()])
      .then(([item, allLive]) => {
        if (!active) return;
        setProduct(item);
        if (item && item.variants.length > 0) {
          setSelectedVariantId(item.variants[0].id);
        }
        if (item) {
          const sameCategory = allLive.filter(
            (p) => p.id !== item.id && p.category === item.category,
          );
          const others = allLive.filter(
            (p) => p.id !== item.id && p.category !== item.category,
          );
          setRelated([...sameCategory, ...others].slice(0, 3));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-12">
        <div className="aspect-[4/5] max-w-xl bg-[#EFEAE0]" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-20 space-y-5 max-w-lg">
        <h1 className="font-display text-[28px] font-normal text-[#171614]">
          {t('notFoundTitle')}
        </h1>
        <p className="text-[15px] text-[#5A554C]">{t('notFoundBody')}</p>
        <Link
          href="/collection"
          className="inline-flex h-12 px-6 bg-[#171614] text-[#F6F2EA] text-[14px] items-center"
        >
          {t('backToCollection')}
        </Link>
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0] ?? {
      id: 'default',
      labelAr: 'قياسي',
      labelEn: 'Standard',
      size: 'Standard',
      color: 'Natural',
      stock: 10,
      sku: product.slug,
    };

  const arrivalDate = calculatePromisedDeliveryDate(
    product.deliveryMinDays,
    product.deliveryMaxDays,
    destination,
  );
  const windowDays = calculateDeliveryWindowDays(
    product.deliveryMinDays,
    product.deliveryMaxDays,
    destination,
  );
  const shippingEgp = calculateShippingEgp(destination);
  const inStock = activeVariant.stock > 0;

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title[locale],
    description: product.description[locale],
    image: product.images,
    sku: activeVariant.sku || product.slug,
    category: product.category,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'EGP',
      price: product.priceEgp,
      availability: inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
  };

  const handleAdd = () => {
    if (!inStock) return;
    addToCart({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      image: product.images[0] ?? '',
      variantId: activeVariant.id,
      variantLabel: {
        ar: activeVariant.labelAr,
        en: activeVariant.labelEn,
      },
      qty,
      unitPrice: product.priceEgp,
      deliveryMinDays: product.deliveryMinDays,
      deliveryMaxDays: product.deliveryMaxDays,
      maxStock: activeVariant.stock,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-0 sm:px-8 py-0 sm:py-12 space-y-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-14 items-start">
        {/* Gallery with click-to-zoom lightbox */}
        <div className="lg:col-span-7 space-y-6">
          {(product.images.length > 0 ? product.images : ['']).map(
            (img, idx) => (
              <div
                key={`${img}-${idx}`}
                className="relative aspect-[4/5] w-full bg-[#EFEAE0] overflow-hidden"
              >
                <ResilientImage
                  src={img}
                  alt={`${product.title[locale]} ${idx + 1}`}
                  priority={idx === 0}
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="w-full h-full object-cover"
                />
                {img && (
                  <button
                    type="button"
                    onClick={() => setZoomImageSrc(img)}
                    className="absolute bottom-4 end-4 min-h-[44px] px-4 bg-[#F6F2EA]/90 border border-[rgba(23,22,20,0.2)] text-[12px] text-[#171614] cursor-pointer"
                  >
                    {t('zoomImage')}
                  </button>
                )}
              </div>
            ),
          )}
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-8 px-4 sm:px-0 py-8 lg:py-0 space-y-6">
          <div className="space-y-2 border-b border-[rgba(23,22,20,0.14)] pb-6">
            <h1 className="font-display text-[28px] sm:text-[34px] font-normal text-[#171614] leading-snug">
              {product.title[locale]}
            </h1>
            <p className="text-[20px] font-semibold text-[#171614] tabular-nums">
              {formatMoney(product.priceEgp, currency, locale, rates)}
            </p>
            <p className="text-[14px] text-[#785A32]">
              {tHome('arrivesBy', {
                date: formatArrivalDate(arrivalDate, locale),
              })}
            </p>
          </div>

          <p className="text-[15px] leading-[1.75] text-[#171614]">
            {product.description[locale]}
          </p>

          {/* Variant picker & Size guide trigger */}
          {product.variants.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[13px] text-[#5A554C]">
                <span>{t('variant')}</span>
                <span className="tabular-nums">
                  {inStock
                    ? t('inStock', {
                        count: formatNumber(activeVariant.stock, locale),
                      })
                    : t('outOfStock')}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const selected = variant.id === activeVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setQty(1);
                      }}
                      className={`min-h-[44px] px-4 border text-[13px] maat-transition cursor-pointer ${
                        selected
                          ? 'border-[#171614] bg-[#171614] text-[#F6F2EA]'
                          : 'border-[rgba(23,22,20,0.22)] text-[#171614] hover:border-[#171614]'
                      }`}
                    >
                      {locale === 'ar' ? variant.labelAr : variant.labelEn}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="min-h-[40px] inline-flex items-center text-[13px] text-[#785A32] underline cursor-pointer"
              >
                {t('sizeGuide')}
              </button>
            </div>
          )}

          {/* Quantity & Destination Country */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="text-[13px] text-[#5A554C] block">
                {t('quantity')}
              </span>
              <div className="h-11 border border-[rgba(23,22,20,0.22)] flex items-center justify-between px-3">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-10 text-lg cursor-pointer"
                >
                  −
                </button>
                <span className="text-[14px] tabular-nums">
                  {formatNumber(qty, locale)}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQty((q) =>
                      Math.min(Math.max(1, activeVariant.stock), q + 1),
                    )
                  }
                  className="w-10 h-10 text-lg cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <label className="space-y-1.5 block">
              <span className="text-[13px] text-[#5A554C] block">
                {t('destinationCountry')}
              </span>
              <select
                value={destination}
                onChange={(e) =>
                  setDestination(e.target.value as DestinationCountry)
                }
                className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[13px] text-[#171614]"
              >
                {SHORTEST_MARKETS_FIRST.map((d) => (
                  <option key={d} value={d}>
                    {tDest(d)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <p className="text-[13px] text-[#5A554C]">
            {t('shippingEstimate', {
              amount: formatMoney(shippingEgp, currency, locale, rates),
              date: formatArrivalDate(arrivalDate, locale),
              days: `${formatNumber(windowDays.minDays, locale)}–${formatNumber(
                windowDays.maxDays,
                locale,
              )}`,
            })}
          </p>

          <button
            type="button"
            disabled={!inStock}
            onClick={handleAdd}
            className="w-full h-[52px] bg-[#171614] text-[#F6F2EA] text-[15px] font-normal maat-transition hover:opacity-90 disabled:opacity-40 cursor-pointer"
          >
            {!inStock
              ? t('outOfStock')
              : added
                ? tHome('addedToBag')
                : t('addToBag')}
          </button>

          <p className="text-[13px] text-[#5A554C]">
            {tHome('secondaryNote')}
          </p>

          {/* Specifications: Material, Dimensions, Box Contents */}
          <div className="border-t border-[rgba(23,22,20,0.14)] pt-6 space-y-4">
            <h2 className="text-[14px] text-[#171614]">
              {t('specifications')}
            </h2>
            <dl className="divide-y divide-[rgba(23,22,20,0.14)] text-[14px]">
              {product.material?.[locale] && (
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#5A554C]">{t('material')}</dt>
                  <dd className="text-[#171614] text-end">
                    {product.material[locale]}
                  </dd>
                </div>
              )}
              {product.dimensions?.[locale] && (
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#5A554C]">{t('dimensions')}</dt>
                  <dd className="text-[#171614] text-end">
                    {product.dimensions[locale]}
                  </dd>
                </div>
              )}
              {product.boxContents?.[locale] && (
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#5A554C]">{t('boxContents')}</dt>
                  <dd className="text-[#171614] text-end">
                    {product.boxContents[locale]}
                  </dd>
                </div>
              )}
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#5A554C]">{t('returnsTitle')}</dt>
                <dd className="text-[#171614] text-end">{t('returnsBody')}</dd>
              </div>
            </dl>
          </div>

          {/* Dated Reviews (Honest Empty State if None) */}
          <div className="border-t border-[rgba(23,22,20,0.14)] pt-6 space-y-4">
            <h2 className="text-[14px] text-[#171614]">{t('reviewsTitle')}</h2>
            {!product.reviews || product.reviews.length === 0 ? (
              <p className="text-[13px] text-[#5A554C]">{t('noReviews')}</p>
            ) : (
              <div className="divide-y divide-[rgba(23,22,20,0.14)]">
                {product.reviews.map((rev) => (
                  <div key={rev.id} className="py-4 space-y-1.5">
                    <div className="flex items-center justify-between text-[12px] text-[#5A554C]">
                      <span>
                        {rev.author} · {rev.city}
                      </span>
                      <span className="tabular-nums">
                        {formatFullDate(rev.date, locale)}
                      </span>
                    </div>
                    <p className="text-[14px] text-[#171614]">
                      {locale === 'ar' ? rev.textAr : rev.textEn}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Related Live Objects */}
      {related.length > 0 && (
        <section className="px-4 sm:px-0 border-t border-[rgba(23,22,20,0.14)] pt-14 space-y-8">
          <h2 className="font-display text-[24px] font-normal text-[#171614]">
            {t('relatedTitle')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {related.map((item) => (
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
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Zoom Image Modal */}
      {zoomImageSrc && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#171614]/90 flex flex-col items-center justify-center p-4"
        >
          <div className="w-full max-w-4xl flex justify-end mb-3">
            <button
              type="button"
              onClick={() => setZoomImageSrc(null)}
              className="min-h-[44px] px-5 bg-[#F6F2EA] text-[#171614] text-[13px] cursor-pointer"
            >
              {t('close')}
            </button>
          </div>
          <div className="max-h-[82vh] w-full max-w-4xl bg-[#EFEAE0] overflow-auto">
            <ResilientImage
              src={zoomImageSrc}
              alt={product.title[locale]}
              className="w-full h-auto object-contain"
            />
          </div>
        </div>
      )}

      {/* Size Guide Drawer/Modal */}
      {sizeGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#171614]/60 flex items-center justify-center p-4"
        >
          <div className="max-w-lg w-full bg-[#F6F2EA] border border-[rgba(23,22,20,0.2)] p-8 space-y-5">
            <div className="flex items-center justify-between border-b border-[rgba(23,22,20,0.14)] pb-3">
              <h2 className="font-display text-[22px] font-normal text-[#171614]">
                {t('sizeGuideTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                className="min-h-[40px] px-3 text-[13px] text-[#5A554C] underline cursor-pointer"
              >
                {t('close')}
              </button>
            </div>
            <p className="text-[14px] leading-[1.7] text-[#5A554C]">
              {t('sizeGuideBody')}
            </p>
            {product.dimensions?.[locale] && (
              <p className="text-[14px] text-[#171614]">
                {t('dimensions')}: {product.dimensions[locale]}
              </p>
            )}
            <dl className="divide-y divide-[rgba(23,22,20,0.14)] text-[13px]">
              {product.variants.map((v) => (
                <div key={v.id} className="py-2.5 flex justify-between gap-4">
                  <span className="text-[#171614]">
                    {locale === 'ar' ? v.labelAr : v.labelEn}
                  </span>
                  <span className="text-[#5A554C]">
                    {v.size} · {v.color}
                  </span>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
