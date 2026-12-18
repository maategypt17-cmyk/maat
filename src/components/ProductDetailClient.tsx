'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { ResilientImage } from '@/components/ResilientImage';
import { Money } from '@/components/Money';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import {
  RateLimitExceededError,
  adminListAllProducts,
  getLiveProductBySlug,
  listLiveProducts,
  submitDemandRequest,
} from '@/lib/store-service';
import { ADMIN_ALLOWLIST_EMAIL } from '@/lib/firebase';
import { formatMoney, formatNumber } from '@/lib/currency';
import {
  SHORTEST_MARKETS_FIRST,
  calculateDeliveryWindowDays,
  calculatePromisedDeliveryDate,
  calculateShippingEgp,
  formatArrivalDate,
} from '@/lib/delivery';
import type { DestinationCountry, Product, ProductVariant } from '@/types/maat';

export function ProductDetailClient({
  slug,
  initialProduct,
  initialRelated,
}: {
  slug: string;
  initialProduct: Product | null;
  initialRelated: Product[];
}) {
  const t = useTranslations('product');
  const tHome = useTranslations('home');
  const tDest = useTranslations('destinations');
  const {
    locale,
    currency,
    currencyReady,
    rates,
    destination,
    setDestination,
    addToCart,
    user,
    authReady,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(initialProduct);
  const [related, setRelated] = useState<Product[]>(initialRelated);
  const [loading, setLoading] = useState(!initialProduct);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const mobileCarouselRef = useRef<HTMLDivElement | null>(null);

  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectionPromptError, setSelectionPromptError] = useState(false);
  const [qty, setQty] = useState<number>(1);
  const [added, setAdded] = useState(false);
  const [zoomImageSrc, setZoomImageSrc] = useState<string | null>(null);

  // Restock alert email form
  const [restockEmail, setRestockEmail] = useState('');
  const [restockBusy, setRestockBusy] = useState(false);
  const [restockSaved, setRestockSaved] = useState(false);
  const [restockError, setRestockError] = useState('');

  const isAdmin =
    Boolean(user) &&
    user?.emailVerified === true &&
    user?.email?.toLowerCase() === ADMIN_ALLOWLIST_EMAIL.toLowerCase();

  useEffect(() => {
    if (!authReady) return;
    const decodedSlug = decodeURIComponent(slug);
    const wantsPreview =
      typeof window !== 'undefined' &&
      (new URLSearchParams(window.location.search).get('preview') === 'drafts' ||
        localStorage.getItem('maat_preview_drafts') === '1' ||
        sessionStorage.getItem('maat_preview_drafts') === '1');

    if (!initialProduct) {
      setLoading(true);
      const loader =
        wantsPreview && isAdmin
          ? adminListAllProducts().then((all) => {
              const visible = all
                .filter((p) => p.status !== 'archived')
                .sort(
                  (a, b) => (a.featuredRank ?? 999) - (b.featuredRank ?? 999),
                );
              return {
                item: visible.find((p) => p.slug === decodedSlug) ?? null,
                allLive: visible,
              };
            })
          : Promise.all([
              getLiveProductBySlug(decodedSlug),
              listLiveProducts(),
            ]).then(([item, allLive]) => ({ item, allLive }));

      loader
        .then(({ item, allLive }) => {
          setProduct(item);
          if (item) {
            const sameCategory = allLive.filter(
              (p) => p.id !== item.id && p.category === item.category,
            );
            const others = allLive.filter(
              (p) => p.id !== item.id && p.category !== item.category,
            );
            setRelated([...sameCategory, ...others].slice(0, 4));
          }
        })
        .catch((err) => {
          console.error('Product load failed:', err);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [slug, initialProduct, authReady, isAdmin]);

  const sizes = useMemo(() => {
    if (!product) return [];
    return Array.from(
      new Set(product.variants.map((v) => v.size).filter(Boolean)),
    );
  }, [product]);

  const colors = useMemo(() => {
    if (!product) return [];
    return Array.from(
      new Set(product.variants.map((v) => v.color).filter(Boolean)),
    );
  }, [product]);

  // Auto-select ONLY when there is 1 option on that axis (never pre-select among multiple options)
  useEffect(() => {
    if (!product) return;
    setSelectedSize(sizes.length === 1 ? sizes[0] : '');
    setSelectedColor(colors.length === 1 ? colors[0] : '');
    setSelectionPromptError(false);
    setActiveImageIdx(0);
    setRestockSaved(false);
  }, [product, sizes, colors]);

  const resolvedVariant: ProductVariant | null = useMemo(() => {
    if (!product) return null;
    if (product.variants.length === 0) {
      return {
        id: 'default',
        labelAr: 'قياسي',
        labelEn: 'Standard',
        size: 'Standard',
        color: 'Natural',
        stock: 10,
        sku: product.slug,
      };
    }
    if (product.variants.length === 1) {
      return product.variants[0];
    }
    const needsSize = sizes.length > 0;
    const needsColor = colors.length > 0;
    if ((needsSize && !selectedSize) || (needsColor && !selectedColor)) {
      return null;
    }
    return (
      product.variants.find(
        (v) =>
          (!needsSize || v.size === selectedSize) &&
          (!needsColor || v.color === selectedColor),
      ) ?? null
    );
  }, [product, sizes, colors, selectedSize, selectedColor]);

  const hasVariantAxes = Boolean(product && product.variants.length > 1);
  const needsSelection =
    hasVariantAxes &&
    ((sizes.length > 1 && !selectedSize) || (colors.length > 1 && !selectedColor));

  const combinationUnavailable = Boolean(
    product && product.variants.length > 1 && !needsSelection && !resolvedVariant,
  );

  const variantStock = resolvedVariant ? resolvedVariant.stock : 0;
  const inStock = Boolean(
    resolvedVariant ? resolvedVariant.stock > 0 : needsSelection,
  );
  const outOfStock = Boolean(
    combinationUnavailable || (resolvedVariant && resolvedVariant.stock <= 0),
  );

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

  const images = (product.images.length > 0 ? product.images : ['']).slice(0, 8);
  const desktopThumbs = images.slice(0, 5);
  const activeDesktopImg = images[activeImageIdx] ?? images[0] ?? '';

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

  const handleCarouselScroll = () => {
    const el = mobileCarouselRef.current;
    if (!el || el.clientWidth <= 0) return;
    const rawIdx = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
    const clamped = Math.max(0, Math.min(images.length - 1, rawIdx));
    setActiveImageIdx(clamped);
  };

  const handleAdd = () => {
    if (needsSelection) {
      setSelectionPromptError(true);
      return;
    }
    if (!resolvedVariant || resolvedVariant.stock <= 0) return;
    setSelectionPromptError(false);
    addToCart({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      image: product.images[0] ?? '',
      variantId: resolvedVariant.id,
      variantLabel: {
        ar: resolvedVariant.labelAr,
        en: resolvedVariant.labelEn,
      },
      qty,
      unitPrice: product.priceEgp,
      deliveryMinDays: product.deliveryMinDays,
      deliveryMaxDays: product.deliveryMaxDays,
      maxStock: resolvedVariant.stock,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockEmail.trim() || restockBusy) return;
    setRestockError('');
    setRestockBusy(true);
    try {
      await submitDemandRequest({
        title: `${product.title[locale]} (${selectedSize || 'Standard'} / ${selectedColor || 'Default'})`,
        category: 'Restock',
        notes: `Availability alert for slug=${product.slug}`,
        destinationCountry: destination,
        budgetEgp: product.priceEgp,
        contact: restockEmail.trim(),
        locale,
      });
      setRestockSaved(true);
      setRestockEmail('');
    } catch (err) {
      if (err instanceof RateLimitExceededError) {
        setRestockError(`${err.retryAfterSeconds}s`);
      } else {
        console.error('Failed to record restock alert:', err);
      }
    } finally {
      setRestockBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-0 sm:px-8 pt-0 sm:pt-12 pb-28 md:pb-16 space-y-20">
      {product.status === 'draft' && (
        <div className="bg-[#171614] text-[#F6F2EA] text-[12px] px-4 py-2 text-center">
          {locale === 'ar'
            ? 'معاينة مسودة (للمسؤول فقط)'
            : 'Draft preview (admin only)'}
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-14 items-start">
        {/* GALLERY */}
        <div className="lg:col-span-7">
          {/* Mobile horizontal swipe carousel */}
          <div className="md:hidden relative">
            <div
              ref={mobileCarouselRef}
              onScroll={handleCarouselScroll}
              className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth"
            >
              {images.map((img, idx) => (
                <div
                  key={`${img}-${idx}`}
                  className="w-full shrink-0 snap-center relative aspect-[4/5] bg-[#EFEAE0]"
                >
                  <ResilientImage
                    src={img}
                    alt={`${product.title[locale]} ${idx + 1}`}
                    priority={idx === 0}
                    sizes="100vw"
                    className="w-full h-full object-cover"
                  />
                  {img && (
                    <button
                      type="button"
                      onClick={() => setZoomImageSrc(img)}
                      className="absolute bottom-3 end-3 min-h-[36px] px-3 bg-[#F6F2EA]/90 border border-[rgba(23,22,20,0.2)] text-[12px] text-[#171614] cursor-pointer"
                    >
                      {t('zoomImage')}
                    </button>
                  )}
                </div>
              ))}
            </div>
            {images.length > 1 && (
              <div className="absolute bottom-3 start-3 px-2.5 py-1 bg-[#171614]/80 text-[#F6F2EA] text-[12px] tabular-nums">
                {formatNumber(activeImageIdx + 1, locale)} /{' '}
                {formatNumber(images.length, locale)}
              </div>
            )}
          </div>

          {/* Desktop primary 4:5 hero + thumbnail strip (up to 5) */}
          <div className="hidden md:block space-y-4">
            <div className="relative aspect-[4/5] w-full bg-[#EFEAE0] overflow-hidden">
              <ResilientImage
                src={activeDesktopImg}
                alt={product.title[locale]}
                priority
                sizes="58vw"
                className="w-full h-full object-cover"
              />
              {activeDesktopImg && (
                <button
                  type="button"
                  onClick={() => setZoomImageSrc(activeDesktopImg)}
                  className="absolute bottom-4 end-4 min-h-[44px] px-4 bg-[#F6F2EA]/90 border border-[rgba(23,22,20,0.2)] text-[12px] text-[#171614] cursor-pointer"
                >
                  {t('zoomImage')}
                </button>
              )}
            </div>

            {desktopThumbs.length > 1 && (
              <div className="grid grid-cols-5 gap-3">
                {desktopThumbs.map((img, idx) => {
                  const selected = idx === activeImageIdx;
                  return (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={`${product.title[locale]} ${idx + 1}`}
                      className={`relative aspect-[4/5] bg-[#EFEAE0] overflow-hidden border cursor-pointer ${
                        selected
                          ? 'border-[#171614]'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <ResilientImage
                        src={img}
                        alt={`${product.title[locale]} ${idx + 1}`}
                        sizes="120px"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* DETAILS COLUMN */}
        <div className="lg:col-span-5 lg:sticky lg:top-8 px-4 sm:px-0 py-8 lg:py-0 space-y-6">
          <div className="space-y-2.5 border-b border-[rgba(23,22,20,0.14)] pb-6">
            {product.room?.[locale] && (
              <p className="text-[12px] tracking-[0.14em] text-[#785A32]">
                {product.room[locale]}
              </p>
            )}
            <h1 className="font-display text-[28px] sm:text-[34px] font-normal text-[#171614] leading-snug">
              {product.title[locale]}
            </h1>
            {product.material?.[locale] && (
              <p className="text-[14px] text-[#5A554C]">
                {product.material[locale]}
              </p>
            )}
            {product.dimensions?.[locale] && (
              <p className="text-[13px] text-[#5A554C] tabular-nums">
                {t('dimensions')}: {product.dimensions[locale]}
              </p>
            )}
            <p className="text-[20px] font-semibold text-[#171614] tabular-nums pt-1">
              <Money amountEgp={product.priceEgp} />
            </p>
            <p
              className="text-[14px] text-[#785A32]"
              suppressHydrationWarning
            >
              {tHome('arrivesBy', {
                date: formatArrivalDate(arrivalDate, locale),
              })}
            </p>
          </div>

          <p className="text-[15px] leading-[1.75] text-[#171614]">
            {product.description[locale]}
          </p>

          {/* SPLIT SIZE PICKER */}
          {sizes.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[13px] text-[#5A554C]">
                <span>
                  {t('size')}
                  {!selectedSize && sizes.length > 1
                    ? ` · ${t('selectSizePrompt')}`
                    : ''}
                </span>
                <Link
                  href="/size-guide"
                  className="text-[#785A32] underline hover:text-[#171614]"
                >
                  {t('sizeGuide')}
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {sizes.map((sz) => {
                  const selected = sz === selectedSize;
                  const possibleForSize = product.variants.some(
                    (v) =>
                      v.size === sz &&
                      (!selectedColor || v.color === selectedColor) &&
                      v.stock > 0,
                  );
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        setSelectedSize(sz);
                        setSelectionPromptError(false);
                        setQty(1);
                      }}
                      className={`min-h-[44px] px-4 border text-[13px] maat-transition cursor-pointer ${
                        selected
                          ? 'border-[#171614] bg-[#171614] text-[#F6F2EA]'
                          : possibleForSize
                            ? 'border-[rgba(23,22,20,0.22)] text-[#171614] hover:border-[#171614]'
                            : 'border-[rgba(23,22,20,0.14)] text-[#5A554C] opacity-65'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SPLIT COLOUR PICKER */}
          {colors.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[13px] text-[#5A554C]">
                <span>
                  {t('color')}
                  {!selectedColor && colors.length > 1
                    ? ` · ${t('selectColorPrompt')}`
                    : ''}
                </span>
                {resolvedVariant && (
                  <span
                    className={`tabular-nums ${
                      resolvedVariant.stock <= 0
                        ? 'text-[#8B2E2E]'
                        : resolvedVariant.stock <= 5
                          ? 'text-[#785A32]'
                          : 'text-[#5A554C]'
                    }`}
                  >
                    {resolvedVariant.stock <= 0
                      ? t('outOfStock')
                      : resolvedVariant.stock <= 5
                        ? t('lowStock', {
                            count: formatNumber(resolvedVariant.stock, locale),
                          })
                        : t('inStock', {
                            count: formatNumber(resolvedVariant.stock, locale),
                          })}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {colors.map((cl) => {
                  const selected = cl === selectedColor;
                  const possibleForColor = product.variants.some(
                    (v) =>
                      v.color === cl &&
                      (!selectedSize || v.size === selectedSize) &&
                      v.stock > 0,
                  );
                  return (
                    <button
                      key={cl}
                      type="button"
                      onClick={() => {
                        setSelectedColor(cl);
                        setSelectionPromptError(false);
                        setQty(1);
                      }}
                      className={`min-h-[44px] px-4 border text-[13px] maat-transition cursor-pointer ${
                        selected
                          ? 'border-[#171614] bg-[#171614] text-[#F6F2EA]'
                          : possibleForColor
                            ? 'border-[rgba(23,22,20,0.22)] text-[#171614] hover:border-[#171614]'
                            : 'border-[rgba(23,22,20,0.14)] text-[#5A554C] opacity-65'
                      }`}
                    >
                      {cl}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {selectionPromptError && needsSelection && (
            <p role="alert" className="text-[13px] text-[#785A32]">
              {t('selectVariantFirst')}
            </p>
          )}

          {/* QUANTITY + DESTINATION */}
          {!outOfStock && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="text-[13px] text-[#5A554C] block">
                  {t('quantity')}
                </span>
                <div className="h-11 border border-[rgba(23,22,20,0.22)] flex items-center justify-between px-3">
                  <button
                    type="button"
                    aria-label={t('decreaseQty')}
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
                    aria-label={t('increaseQty')}
                    onClick={() =>
                      setQty((q) =>
                        Math.min(
                          Math.max(1, variantStock || 10),
                          q + 1,
                        ),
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
          )}

          {/* OUT OF STOCK RESTOCK EMAIL FORM OR PRIMARY CTA */}
          {outOfStock ? (
            <div className="border border-[rgba(23,22,20,0.2)] bg-[#EFEAE0] p-5 space-y-3">
              <p className="text-[14px] text-[#171614] font-medium">
                {t('outOfStock')}
              </p>
              {restockSaved ? (
                <p className="text-[13px] text-[#785A32]">{t('restockSaved')}</p>
              ) : (
                <form onSubmit={handleRestockSubmit} className="space-y-2.5">
                  <label className="block text-[13px] text-[#5A554C]">
                    {t('restockTitle')}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      required
                      value={restockEmail}
                      onChange={(e) => setRestockEmail(e.target.value)}
                      placeholder={t('restockPlaceholder')}
                      className="flex-1 h-11 px-3 bg-[#F6F2EA] border border-[rgba(23,22,20,0.22)] text-[13px]"
                    />
                    <button
                      type="submit"
                      disabled={restockBusy}
                      className="h-11 px-4 bg-[#171614] text-[#F6F2EA] text-[13px] cursor-pointer disabled:opacity-50"
                    >
                      {t('restockSubmit')}
                    </button>
                  </div>
                  {restockError && (
                    <p role="alert" className="text-[12px] text-[#8B2E2E] tabular-nums">
                      {restockError}
                    </p>
                  )}
                </form>
              )}
            </div>
          ) : (
            <button
              type="button"
              disabled={!inStock}
              onClick={handleAdd}
              className="w-full h-[52px] bg-[#171614] text-[#F6F2EA] text-[15px] font-normal maat-transition hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              {added ? tHome('addedToBag') : t('addToBag')}
            </button>
          )}

          {/* 3-LINE QUIET TRUST BLOCK */}
          <ul className="space-y-1.5 text-[13px] text-[#5A554C] border-t border-[rgba(23,22,20,0.14)] pt-4">
            <li>· {t('trustLine1')}</li>
            <li>· {t('trustLine2')}</li>
            <li>· {t('trustLine3')}</li>
          </ul>
          <WhatsAppButton
            message={`${product.title[locale]} (${product.slug})`}
            className="w-full"
          />

          {/* 5 ORDERED ACCORDION SECTIONS (FIRST OPEN BY DEFAULT) */}
          <div className="border-t border-[rgba(23,22,20,0.14)] divide-y divide-[rgba(23,22,20,0.14)]">
            <details open className="group py-4">
              <summary className="flex items-center justify-between text-[14px] text-[#171614] cursor-pointer list-none">
                <span>{t('specifications')}</span>
                <span className="text-[#5A554C] text-[16px]">+</span>
              </summary>
              <dl className="pt-3 space-y-2 text-[14px]">
                {product.material?.[locale] && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#5A554C]">{t('material')}</dt>
                    <dd className="text-[#171614] text-end">
                      {product.material[locale]}
                    </dd>
                  </div>
                )}
                {product.dimensions?.[locale] && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#5A554C]">{t('dimensions')}</dt>
                    <dd className="text-[#171614] text-end">
                      {product.dimensions[locale]}
                    </dd>
                  </div>
                )}
                {product.weightGrams && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#5A554C]">{t('weight')}</dt>
                    <dd className="text-[#171614] text-end tabular-nums">
                      {formatNumber(product.weightGrams, locale)}{' '}
                      {t('gramsUnit')}
                    </dd>
                  </div>
                )}
              </dl>
            </details>

            <details className="group py-4">
              <summary className="flex items-center justify-between text-[14px] text-[#171614] cursor-pointer list-none">
                <span>{t('boxContents')}</span>
                <span className="text-[#5A554C] text-[16px]">+</span>
              </summary>
              <p className="pt-3 text-[14px] leading-[1.7] text-[#5A554C]">
                {product.boxContents?.[locale] || product.title[locale]}
              </p>
            </details>

            <details className="group py-4">
              <summary className="flex items-center justify-between text-[14px] text-[#171614] cursor-pointer list-none">
                <span>{t('aboutObject')}</span>
                <span className="text-[#5A554C] text-[16px]">+</span>
              </summary>
              <div className="pt-3 space-y-2 text-[14px] leading-[1.7] text-[#5A554C]">
                <p>{product.story?.[locale] || product.description[locale]}</p>
                {product.origin && (
                  <p className="text-[#171614]">
                    {t('origin')}: {product.origin}
                  </p>
                )}
              </div>
            </details>

            <details className="group py-4">
              <summary className="flex items-center justify-between text-[14px] text-[#171614] cursor-pointer list-none">
                <span>{t('careTitle')}</span>
                <span className="text-[#5A554C] text-[16px]">+</span>
              </summary>
              <p className="pt-3 text-[14px] leading-[1.7] text-[#5A554C]">
                {product.care?.[locale] || t('returnsBody')}
              </p>
            </details>

            <details className="group py-4">
              <summary className="flex items-center justify-between text-[14px] text-[#171614] cursor-pointer list-none">
                <span>{t('deliveryReturnsTitle')}</span>
                <span className="text-[#5A554C] text-[16px]">+</span>
              </summary>
              <div className="pt-3 space-y-2 text-[14px] leading-[1.7] text-[#5A554C]">
                <p suppressHydrationWarning>
                  {t('shippingEstimate', {
                    amount: currencyReady
                      ? formatMoney(shippingEgp, currency, locale, rates)
                      : '—',
                    date: formatArrivalDate(arrivalDate, locale),
                    days: `${formatNumber(windowDays.minDays, locale)}–${formatNumber(
                      windowDays.maxDays,
                      locale,
                    )}`,
                  })}
                </p>
                <p>
                  {t('returnsBody')}{' '}
                  <Link href="/returns" className="underline text-[#171614]">
                    {t('returnsTitle')}
                  </Link>
                </p>
              </div>
            </details>
          </div>
        </div>
      </div>

      {/* RELATED PRODUCTS (UP TO 4) */}
      {related.length > 0 && (
        <section className="px-4 sm:px-0 border-t border-[rgba(23,22,20,0.14)] pt-14 space-y-8">
          <h2 className="font-display text-[24px] font-normal text-[#171614]">
            {t('relatedTitle')}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {related.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                href={`/collection/${item.slug}`}
                className="group block space-y-3"
              >
                <div className="aspect-[4/5] w-full bg-[#EFEAE0] overflow-hidden">
                  <ResilientImage
                    src={item.images[0]}
                    alt={item.title[locale]}
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="w-full h-full object-cover maat-transition group-hover:opacity-95"
                  />
                </div>
                <div className="space-y-1 pt-1">
                  <h3 className="text-[16px] font-normal text-[#171614]">
                    {item.title[locale]}
                  </h3>
                  <p className="text-[14px] font-semibold text-[#171614] tabular-nums">
                    <Money amountEgp={item.priceEgp} />
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* MOBILE STICKY BUY BAR (MAX ~64PX TALL) */}
      {!outOfStock && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#F6F2EA] border-t border-[rgba(23,22,20,0.16)] px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] text-[#171614] truncate">
              {product.title[locale]}
            </p>
            <p className="text-[14px] font-semibold text-[#171614] tabular-nums">
              <Money amountEgp={product.priceEgp} />
            </p>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            className="h-11 px-5 shrink-0 bg-[#171614] text-[#F6F2EA] text-[13px] cursor-pointer"
          >
            {added ? tHome('addedToBag') : t('addToBag')}
          </button>
        </div>
      )}

      {/* LIGHTBOX */}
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
    </div>
  );
}
