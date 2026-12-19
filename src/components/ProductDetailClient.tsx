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
  listApprovedProductReviews,
  listLiveProducts,
  submitDemandRequest,
} from '@/lib/store-service';
import { SIX_DEPARTMENTS_CATALOG } from '@/lib/departments-catalog';
import { ADMIN_ALLOWLIST_EMAIL } from '@/lib/firebase';
import { formatMoney, formatNumber } from '@/lib/currency';
import {
  SHORTEST_MARKETS_FIRST,
  calculateDeliveryWindowDays,
  calculatePromisedDeliveryDate,
  calculateShippingEgp,
  formatArrivalDate,
} from '@/lib/delivery';
import type {
  DestinationCountry,
  Product,
  ProductVariant,
  VerifiedReview,
} from '@/types/maat';

const LEGACY_HOMEWARE_SLUGS = new Set([
  'siwa-limestone-vessel',
  'luxor-alabaster-lamp',
  'cairo-brass-tray',
  'akhmim-linen-throw',
  'fayoum-stoneware-bowl',
  'honed-travertine-dish',
]);

function isLegacyProduct(p: Product | null): boolean {
  if (!p) return false;
  return (
    LEGACY_HOMEWARE_SLUGS.has(p.slug) ||
    p.images.some((img) => img.startsWith('/edition/'))
  );
}

function hasValidPrice(p: Product | null): boolean {
  return Boolean(p && Number.isFinite(p.priceEgp) && p.priceEgp > 0);
}

function getFashionRelated(target: Product, pool: Product[]): Product[] {
  const cleanPool = pool.filter(
    (p) => !isLegacyProduct(p) && hasValidPrice(p) && p.id !== target.id,
  );
  const sameCategory = cleanPool.filter((p) => p.category === target.category);
  const others = cleanPool.filter((p) => p.category !== target.category);
  return [...sameCategory, ...others].slice(0, 4);
}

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
  const tRev = useTranslations('reviews');
  const {
    locale,
    currency,
    rates,
    destination,
    setDestination,
    addToCart,
    user,
    authReady,
    settings,
  } = useStore();

  const decodedInitialSlug = (() => {
    try {
      return decodeURIComponent(slug);
    } catch {
      return slug;
    }
  })();

  const resolvedInitial = (() => {
    if (initialProduct && !isLegacyProduct(initialProduct) && hasValidPrice(initialProduct)) {
      return initialProduct;
    }
    return (
      SIX_DEPARTMENTS_CATALOG.find((p) => p.slug === decodedInitialSlug) ?? null
    );
  })();

  const [product, setProduct] = useState<Product | null>(resolvedInitial);
  const [related, setRelated] = useState<Product[]>(() => {
    const cleanRelated = initialRelated.filter((p) => !isLegacyProduct(p));
    if (cleanRelated.length > 0) return cleanRelated;
    if (resolvedInitial) {
      return getFashionRelated(resolvedInitial, SIX_DEPARTMENTS_CATALOG);
    }
    return [];
  });
  const [loading, setLoading] = useState(!resolvedInitial);
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => {
    setToday(new Date());
  }, []);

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
  const [approvedReviews, setApprovedReviews] = useState<VerifiedReview[]>([]);

  useEffect(() => {
    if (!product?.id) {
      setApprovedReviews([]);
      return;
    }
    let cancelled = false;
    void listApprovedProductReviews(product.id).then((list) => {
      if (!cancelled) setApprovedReviews(list);
    });
    return () => {
      cancelled = true;
    };
  }, [product?.id]);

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

    if (!resolvedInitial) {
      setLoading(true);
      const loader =
        wantsPreview && isAdmin
          ? adminListAllProducts().then((all) => {
              const visible = all
                .filter((p) => p.status !== 'archived' && !isLegacyProduct(p))
                .sort(
                  (a, b) => (a.featuredRank ?? 999) - (b.featuredRank ?? 999),
                );
              return {
                item:
                  visible.find((p) => p.slug === decodedSlug) ??
                  SIX_DEPARTMENTS_CATALOG.find((p) => p.slug === decodedSlug) ??
                  null,
                allLive: visible.length > 0 ? visible : SIX_DEPARTMENTS_CATALOG,
              };
            })
          : Promise.all([
              getLiveProductBySlug(decodedSlug),
              listLiveProducts(),
            ]).then(([item, allLive]) => {
              const cleanLive = allLive.filter((p) => !isLegacyProduct(p));
              const fashionItem =
                item && !isLegacyProduct(item)
                  ? item
                  : (SIX_DEPARTMENTS_CATALOG.find(
                      (p) => p.slug === decodedSlug,
                    ) ?? null);
              return {
                item: fashionItem,
                allLive:
                  cleanLive.length > 0 ? cleanLive : SIX_DEPARTMENTS_CATALOG,
              };
            });

      loader
        .then(({ item, allLive }) => {
          setProduct(item);
          if (item) {
            setRelated(getFashionRelated(item, allLive));
          }
        })
        .catch((err) => {
          console.error('Product load failed:', err);
          const fallback =
            SIX_DEPARTMENTS_CATALOG.find((p) => p.slug === decodedSlug) ?? null;
          setProduct(fallback);
          if (fallback) {
            setRelated(getFashionRelated(fallback, SIX_DEPARTMENTS_CATALOG));
          }
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [slug, resolvedInitial, authReady, isAdmin]);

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

  // Auto-select ONLY when there is 1 option on that axis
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
        <div className="aspect-[3/4] max-w-xl bg-line/50" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-24 space-y-6 max-w-[60ch]">
        <h1 className="font-display text-[32px] font-normal text-green">
          {t('notFoundTitle')}
        </h1>
        <p className="text-[16px] leading-[1.9] text-muted">
          {t('notFoundBody')}
        </p>
        <Link
          href="/collection"
          className="inline-flex h-12 px-8 maat-btn-primary text-[14px] items-center"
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
    today ?? new Date(),
  );
  const windowDays = calculateDeliveryWindowDays(
    product.deliveryMinDays,
    product.deliveryMaxDays,
    destination,
  );
  const shippingEgp = calculateShippingEgp(
    destination,
    'standard',
    settings.shippingRatesEgp,
    settings.expressSurchargeEgp,
  );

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
    <div className="mx-auto max-w-[1280px] px-0 sm:px-8 pt-0 sm:pt-14 pb-28 md:pb-[120px] space-y-[72px] lg:space-y-[120px]">
      {product.status === 'draft' && (
        <div className="bg-green-deep text-ivory text-[14px] px-4 py-2.5 text-center border-b border-gold">
          {locale === 'ar'
            ? 'معاينة مسودة (للمسؤول فقط)'
            : 'Draft preview (admin only)'}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-16 items-start">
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
                  className="w-full shrink-0 snap-center relative aspect-[3/4] bg-line/40"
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
                      className="absolute bottom-3 end-3 min-h-[36px] px-4 bg-ivory border border-line text-[14px] text-green hover:border-gold maat-transition cursor-pointer"
                    >
                      {t('zoomImage')}
                    </button>
                  )}
                </div>
              ))}
            </div>
            {images.length > 1 && (
              <div className="absolute bottom-3 start-3 px-3 py-1 bg-green-deep/85 text-ivory text-[14px] tabular-nums">
                {formatNumber(activeImageIdx + 1, locale)} /{' '}
                {formatNumber(images.length, locale)}
              </div>
            )}
          </div>

          {/* Desktop primary 3:4 hero + thumbnail strip */}
          <div className="hidden md:block space-y-5">
            <div className="relative aspect-[3/4] w-full bg-line/40 overflow-hidden">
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
                  className="absolute bottom-4 end-4 min-h-[44px] px-5 bg-ivory border border-line text-[14px] text-green hover:border-gold maat-transition cursor-pointer"
                >
                  {t('zoomImage')}
                </button>
              )}
            </div>

            {desktopThumbs.length > 1 && (
              <div className="grid grid-cols-5 gap-4">
                {desktopThumbs.map((img, idx) => {
                  const selected = idx === activeImageIdx;
                  return (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={`${product.title[locale]} ${idx + 1}`}
                      className={`relative aspect-[3/4] bg-line/40 overflow-hidden border cursor-pointer maat-transition ${
                        selected
                          ? 'border-gold'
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
        <div className="lg:col-span-5 lg:sticky lg:top-20 px-4 sm:px-0 py-8 lg:py-0 space-y-7 max-w-[60ch]">
          <div className="space-y-3 border-b border-line pb-7">
            {product.room?.[locale] && (
              <p
                className={`text-[14px] text-gold ${
                  locale === 'en' ? 'uppercase tracking-[0.08em]' : ''
                }`}
              >
                {product.room[locale]}
              </p>
            )}
            <h1 className="font-display text-[32px] lg:text-[42px] font-normal text-green leading-[1.18]">
              {product.title[locale]}
            </h1>
            {product.material?.[locale] && (
              <p className="text-[15px] text-muted">
                {product.material[locale]}
              </p>
            )}
            {product.dimensions?.[locale] && (
              <p className="text-[14px] text-muted tabular-nums">
                {t('dimensions')}: {product.dimensions[locale]}
              </p>
            )}
            <p className="text-[22px] text-green whitespace-nowrap tabular-nums pt-1">
              <Money amountEgp={product.priceEgp} />
            </p>
            <p className="text-[14px] text-muted min-h-[1.35rem]">
              {arrivalDate
                ? tHome('arrivesBy', {
                    date: formatArrivalDate(arrivalDate, locale),
                  })
                : '\u00A0'}
            </p>
          </div>

          <p className="text-[16px] lg:text-[17px] leading-[1.9] text-ink">
            {product.description[locale]}
          </p>

          {/* SPLIT SIZE PICKER */}
          {sizes.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[14px] text-muted">
                <span>
                  {t('size')}
                  {!selectedSize && sizes.length > 1
                    ? ` · ${t('selectSizePrompt')}`
                    : ''}
                </span>
                <Link
                  href="/size-guide"
                  className="text-green border-b border-green hover:text-gold hover:border-gold maat-transition"
                >
                  {t('sizeGuide')}
                </Link>
              </div>
              <div className="flex flex-wrap gap-2.5">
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
                      className={`min-h-[44px] px-5 border text-[14px] maat-transition cursor-pointer ${
                        selected
                          ? 'border-gold bg-green text-ivory'
                          : possibleForSize
                            ? 'border-line text-ink hover:border-gold'
                            : 'border-line text-muted opacity-65'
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
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[14px] text-muted">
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
                        ? 'text-ink'
                        : resolvedVariant.stock <= 5
                          ? 'text-gold'
                          : 'text-muted'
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
              <div className="flex flex-wrap gap-2.5">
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
                      className={`min-h-[44px] px-5 border text-[14px] maat-transition cursor-pointer ${
                        selected
                          ? 'border-gold bg-green text-ivory'
                          : possibleForColor
                            ? 'border-line text-ink hover:border-gold'
                            : 'border-line text-muted opacity-65'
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
            <p
              role="alert"
              className="text-[14px] text-ink border-b border-gold pb-1 inline-block"
            >
              {t('selectVariantFirst')}
            </p>
          )}

          {/* QUANTITY + DESTINATION */}
          {!outOfStock && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <span className="text-[14px] text-muted block">
                  {t('quantity')}
                </span>
                <div className="h-11 border-b border-line flex items-center justify-between px-2 text-ink">
                  <button
                    type="button"
                    aria-label={t('decreaseQty')}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-10 h-10 text-lg hover:text-gold maat-transition cursor-pointer"
                  >
                    −
                  </button>
                  <span className="text-[15px] tabular-nums">
                    {formatNumber(qty, locale)}
                  </span>
                  <button
                    type="button"
                    aria-label={t('increaseQty')}
                    onClick={() =>
                      setQty((q) =>
                        Math.min(Math.max(1, variantStock || 10), q + 1),
                      )
                    }
                    className="w-10 h-10 text-lg hover:text-gold maat-transition cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <label className="space-y-1.5 block">
                <span className="text-[14px] text-muted block">
                  {t('destinationCountry')}
                </span>
                <select
                  value={destination}
                  onChange={(e) =>
                    setDestination(e.target.value as DestinationCountry)
                  }
                  className="w-full h-11 px-1 maat-input text-[14px]"
                >
                  {SHORTEST_MARKETS_FIRST.map((d) => (
                    <option key={d} value={d} className="bg-ivory text-ink">
                      {tDest(d)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {/* PRE-CTA SUMMARY: Delivered cost, arrival date, 14-day return */}
          <div className="border-t border-b border-gold/50 py-4 space-y-1.5 text-[14px]">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-muted">{t('deliveredCostLabel')}</span>
              <span className="text-green tabular-nums whitespace-nowrap" suppressHydrationWarning>
                {formatMoney(product.priceEgp + shippingEgp, currency, locale, rates)}
              </span>
            </div>
            <p className="text-muted tabular-nums" suppressHydrationWarning>
              {t('summaryArrivalLine', {
                date: formatArrivalDate(arrivalDate, locale),
                days: `${formatNumber(windowDays.minDays, locale)}–${formatNumber(windowDays.maxDays, locale)}`,
              })}
            </p>
            <p className="text-muted">
              {t('summaryReturnLine')}{' '}
              <Link
                href="/returns"
                className="text-green border-b border-green hover:text-gold hover:border-gold maat-transition"
              >
                {t('returnsTitle')}
              </Link>
            </p>
          </div>

          {/* OUT OF STOCK RESTOCK EMAIL FORM OR PRIMARY CTA */}
          {outOfStock ? (
            <div className="border-t border-b border-line py-6 space-y-4">
              <p className="text-[15px] text-green">{t('outOfStock')}</p>
              {restockSaved ? (
                <p className="text-[14px] text-ink border-b border-gold pb-1 inline-block">
                  {t('restockSaved')}
                </p>
              ) : (
                <form onSubmit={handleRestockSubmit} className="space-y-3">
                  <label className="block text-[14px] text-muted">
                    {t('restockTitle')}
                  </label>
                  <div className="flex gap-3">
                    <input
                      type="email"
                      required
                      value={restockEmail}
                      onChange={(e) => setRestockEmail(e.target.value)}
                      placeholder={t('restockPlaceholder')}
                      className="flex-1 h-11 px-1 maat-input text-[15px]"
                    />
                    <button
                      type="submit"
                      disabled={restockBusy}
                      className="h-11 px-6 maat-btn-primary text-[14px] cursor-pointer disabled:opacity-50"
                    >
                      {t('restockSubmit')}
                    </button>
                  </div>
                  {restockError && (
                    <p
                      role="alert"
                      className="text-[14px] text-ink border-b border-gold pb-1 inline-block tabular-nums"
                    >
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
              className="w-full h-[54px] maat-btn-primary text-[15px] font-normal disabled:opacity-40 cursor-pointer"
            >
              {added ? tHome('addedToBag') : t('addToBag')}
            </button>
          )}

          {/* 3-LINE QUIET TRUST BLOCK + GIFT PACKAGING NOTE */}
          <ul className="space-y-2 text-[14px] text-muted border-t border-line pt-5">
            <li>· {t('trustLine1')}</li>
            <li>· {t('trustLine2')}</li>
            <li>· {t('trustLine3')}</li>
            <li className="text-ink pt-1">· {t('giftPackagingNote')}</li>
          </ul>
          <div className="space-y-2.5">
            <WhatsAppButton
              message={
                locale === 'ar'
                  ? `مرحباً ماعت، أود الاستفسار عن: ${product.title.ar} — ${formatMoney(product.priceEgp, currency, locale, rates)} (${product.slug})`
                  : `Hello MAAT, I would like to ask about: ${product.title.en} — ${formatMoney(product.priceEgp, currency, locale, rates)} (${product.slug})`
              }
              className="w-full"
            />
            {settings.supportEmail && (
              <a
                href={`mailto:${settings.supportEmail}?subject=${encodeURIComponent(
                  `${product.title[locale]} (${product.slug})`,
                )}`}
                className="w-full inline-flex min-h-[44px] items-center justify-center px-6 text-[14px] maat-btn-secondary"
              >
                {t('emailSupport')} · {settings.supportEmail}
              </a>
            )}
          </div>

          {/* 5 ORDERED ACCORDION SECTIONS */}
          <div className="border-t border-line divide-y divide-line">
            <details open className="group py-5">
              <summary className="flex items-center justify-between text-[15px] text-green cursor-pointer list-none">
                <span>{t('specifications')}</span>
                <span className="text-gold text-[18px]">+</span>
              </summary>
              <dl className="pt-4 space-y-2.5 text-[15px]">
                {product.material?.[locale] && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">{t('material')}</dt>
                    <dd className="text-ink text-end">
                      {product.material[locale]}
                    </dd>
                  </div>
                )}
                {product.dimensions?.[locale] && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">{t('dimensions')}</dt>
                    <dd className="text-ink text-end">
                      {product.dimensions[locale]}
                    </dd>
                  </div>
                )}
                {product.weightGrams && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">{t('weight')}</dt>
                    <dd className="text-ink text-end tabular-nums">
                      {formatNumber(product.weightGrams, locale)}{' '}
                      {t('gramsUnit')}
                    </dd>
                  </div>
                )}
              </dl>
            </details>

            <details className="group py-5">
              <summary className="flex items-center justify-between text-[15px] text-green cursor-pointer list-none">
                <span>{t('boxContents')}</span>
                <span className="text-gold text-[18px]">+</span>
              </summary>
              <p className="pt-4 text-[15px] leading-[1.9] text-muted">
                {product.boxContents?.[locale] || product.title[locale]}
              </p>
            </details>

            <details className="group py-5">
              <summary className="flex items-center justify-between text-[15px] text-green cursor-pointer list-none">
                <span>{t('aboutObject')}</span>
                <span className="text-gold text-[18px]">+</span>
              </summary>
              <div className="pt-4 space-y-2.5 text-[15px] leading-[1.9] text-muted">
                <p>{product.story?.[locale] || product.description[locale]}</p>
                {product.origin && (
                  <p className="text-ink">
                    {t('origin')}: {product.origin}
                  </p>
                )}
              </div>
            </details>

            <details className="group py-5">
              <summary className="flex items-center justify-between text-[15px] text-green cursor-pointer list-none">
                <span>{t('careTitle')}</span>
                <span className="text-gold text-[18px]">+</span>
              </summary>
              <p className="pt-4 text-[15px] leading-[1.9] text-muted">
                {product.care?.[locale] || t('returnsBody')}
              </p>
            </details>

            <details className="group py-5">
              <summary className="flex items-center justify-between text-[15px] text-green cursor-pointer list-none">
                <span>{t('deliveryReturnsTitle')}</span>
                <span className="text-gold text-[18px]">+</span>
              </summary>
              <div className="pt-4 space-y-2.5 text-[15px] leading-[1.9] text-muted">
                <p suppressHydrationWarning>
                  {t('shippingEstimate', {
                    amount: formatMoney(shippingEgp, currency, locale, rates),
                    date: formatArrivalDate(arrivalDate, locale),
                    days: `${formatNumber(windowDays.minDays, locale)}–${formatNumber(
                      windowDays.maxDays,
                      locale,
                    )}`,
                  })}
                </p>
                <p>
                  {t('returnsBody')}{' '}
                  <Link
                    href="/returns"
                    className="text-green border-b border-green hover:text-gold hover:border-gold maat-transition"
                  >
                    {t('returnsTitle')}
                  </Link>
                </p>
              </div>
            </details>
          </div>
        </div>
      </div>

      {/* VERIFIED REVIEWS — shown only when at least 1 approved review exists */}
      {approvedReviews.length > 0 && (
        <section className="px-4 sm:px-0 border-t border-line pt-14 space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="font-display text-[28px] lg:text-[32px] font-normal text-green">
              {tRev('sectionTitle')}
            </h2>
            <p className="text-[15px] text-green tabular-nums">
              {formatNumber(
                Math.round(
                  (approvedReviews.reduce((s, r) => s + r.rating, 0) /
                    approvedReviews.length) *
                    10,
                ) / 10,
                locale,
              )}{' '}
              / {formatNumber(5, locale)} ·{' '}
              <span className="text-muted">
                {tRev('verifiedCount', {
                  count: formatNumber(approvedReviews.length, locale),
                })}
              </span>
            </p>
          </div>
          <div className="divide-y divide-line border-t border-b border-line">
            {approvedReviews.map((rev) => (
              <article key={rev.id} className="py-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 text-[14px]">
                  <div className="flex items-center gap-3">
                    <span className="text-green font-normal">{rev.authorName}</span>
                    <span className="text-[12px] text-gold border-b border-gold pb-0.5">
                      {tRev('verifiedBadge')}
                    </span>
                  </div>
                  <span className="text-green tabular-nums">
                    {'★'.repeat(rev.rating)}
                    {'☆'.repeat(Math.max(0, 5 - rev.rating))}
                  </span>
                </div>
                <p className="text-[15px] leading-[1.9] text-ink max-w-[65ch]">
                  {rev.comment}
                </p>
                {rev.photoDataUrl && (
                  <img
                    src={rev.photoDataUrl}
                    alt={rev.authorName}
                    className="w-24 h-28 object-cover border border-line"
                  />
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* CURATED COMPLETE THE LOOK — complementary items from other categories */}
      {(() => {
        const usedCats = new Set<string>([product.category]);
        const lookItems: Product[] = [];
        for (const cand of SIX_DEPARTMENTS_CATALOG) {
          if (cand.id === product.id || usedCats.has(cand.category)) continue;
          if (!hasValidPrice(cand)) continue;
          usedCats.add(cand.category);
          lookItems.push(cand);
          if (lookItems.length >= 3) break;
        }
        if (lookItems.length === 0) return null;
        return (
          <section className="px-4 sm:px-0 border-t border-line pt-14 lg:pt-20 space-y-8">
            <h2 className="font-display text-[28px] lg:text-[34px] font-normal text-green">
              {t('completeTheLookTitle')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-10">
              {lookItems.map((item) => (
                <Link
                  key={item.id}
                  href={`/collection/${item.slug}`}
                  className="group block space-y-3"
                >
                  <div className="aspect-[3/4] w-full bg-line/40 overflow-hidden">
                    <ResilientImage
                      src={item.images[0]}
                      alt={item.title[locale]}
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="w-full h-full object-cover maat-transition group-hover:brightness-[1.04]"
                    />
                  </div>
                  <div className="space-y-1 pt-1">
                    <h3 className="font-display text-[18px] font-normal text-green">
                      <span className="maat-product-name">
                        {item.title[locale]}
                      </span>
                    </h3>
                    <p className="text-[15px] text-green whitespace-nowrap tabular-nums">
                      <Money amountEgp={item.priceEgp} />
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })()}

      {/* RELATED PRODUCTS (UP TO 4) */}
      {related.length > 0 && (
        <section className="px-4 sm:px-0 border-t border-line pt-[72px] lg:pt-[120px] space-y-10">
          <h2 className="font-display text-[28px] lg:text-[34px] font-normal text-green">
            {t('relatedTitle')}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 sm:gap-x-8 gap-y-12">
            {related.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                href={`/collection/${item.slug}`}
                className="group block space-y-4"
              >
                <div className="aspect-[3/4] w-full bg-line/40 overflow-hidden">
                  <ResilientImage
                    src={item.images[0]}
                    alt={item.title[locale]}
                    sizes="(max-width: 768px) 50vw, 25vw"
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
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* MOBILE STICKY BUY BAR */}
      {!outOfStock && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-ivory border-t border-gold px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-[17px] text-green truncate">
              {product.title[locale]}
            </p>
            <p className="text-[14px] text-green whitespace-nowrap tabular-nums">
              <Money amountEgp={product.priceEgp} />
            </p>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            className="h-11 px-6 shrink-0 maat-btn-primary text-[14px] cursor-pointer"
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
          className="fixed inset-0 z-50 bg-green-deep/90 flex flex-col items-center justify-center p-4"
        >
          <div className="w-full max-w-4xl flex justify-end mb-3">
            <button
              type="button"
              onClick={() => setZoomImageSrc(null)}
              className="min-h-[44px] px-6 bg-ivory text-green border border-gold text-[14px] cursor-pointer"
            >
              {t('close')}
            </button>
          </div>
          <div className="max-h-[82vh] w-full max-w-4xl bg-line/40 overflow-auto">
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
