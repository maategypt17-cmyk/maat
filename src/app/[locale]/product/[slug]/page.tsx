'use client';

import { use, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { ResilientImage } from '@/components/ResilientImage';
import { getLiveProductBySlug } from '@/lib/store-service';
import { formatMoney, formatNumber } from '@/lib/currency';
import {
  calculatePromisedDeliveryDate,
  calculateShippingEgp,
  formatArrivalDate,
  formatFullDate,
} from '@/lib/delivery';
import type { DestinationCountry, Product } from '@/types/maat';

const DESTINATIONS: DestinationCountry[] = [
  'EG_CAIRO',
  'EG_OTHER',
  'SA',
  'AE',
  'INTL',
];

export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const t = useTranslations('product');
  const tHome = useTranslations('home');
  const tDest = useTranslations('destinations');
  const { locale, currency, destination, setDestination, addToCart } =
    useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [qty, setQty] = useState<number>(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    getLiveProductBySlug(decodeURIComponent(slug))
      .then((item) => {
        if (active) {
          setProduct(item);
          if (item && item.variants.length > 0) {
            setSelectedVariantId(item.variants[0].id);
          }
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
        <h1 className="text-[24px] font-normal text-[#171614]">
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
  const shippingEgp = calculateShippingEgp(destination);
  const inStock = activeVariant.stock > 0;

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
    <div className="mx-auto max-w-[1280px] px-0 sm:px-8 py-0 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-14 items-start">
        {/* Editorial Photography: Plain ground then in-use */}
        <div className="lg:col-span-7 space-y-6">
          {(product.images.length > 0 ? product.images : ['']).map(
            (img, idx) => (
              <div
                key={`${img}-${idx}`}
                className="aspect-[4/5] w-full bg-[#EFEAE0] overflow-hidden"
              >
                <ResilientImage
                  src={img}
                  alt={`${product.title[locale]} ${idx + 1}`}
                  priority={idx === 0}
                  className="w-full h-full object-cover"
                />
              </div>
            ),
          )}
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-8 px-4 sm:px-0 py-8 lg:py-0 space-y-6">
          <div className="space-y-2 border-b border-[rgba(23,22,20,0.14)] pb-6">
            <h1 className="text-[22px] sm:text-[26px] font-normal text-[#171614] leading-snug">
              {product.title[locale]}
            </h1>
            <p className="text-[20px] font-semibold text-[#171614] tabular-nums">
              {formatMoney(product.priceEgp, currency, locale)}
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

          {/* Variant picker */}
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
                      className={`h-11 px-4 border text-[13px] maat-transition cursor-pointer ${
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
                  className="w-8 h-8 text-lg cursor-pointer"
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
                  className="w-8 h-8 text-lg cursor-pointer"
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
                {DESTINATIONS.map((d) => (
                  <option key={d} value={d}>
                    {tDest(d)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <p className="text-[13px] text-[#5A554C]">
            {t('shippingEstimate', {
              amount: formatMoney(shippingEgp, currency, locale),
              date: formatArrivalDate(arrivalDate, locale),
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

          {/* Dated Reviews */}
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
    </div>
  );
}
