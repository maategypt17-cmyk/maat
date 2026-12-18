'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { ResilientImage } from '@/components/ResilientImage';
import { Money } from '@/components/Money';
import { adminListAllProducts, listLiveProducts } from '@/lib/store-service';
import { ADMIN_ALLOWLIST_EMAIL } from '@/lib/firebase';
import { formatMoney, formatNumber } from '@/lib/currency';
import {
  SHORTEST_MARKETS_FIRST,
  calculatePromisedDeliveryDate,
  calculateShippingEgp,
  formatArrivalDate,
} from '@/lib/delivery';
import type { DestinationCountry, Product } from '@/types/maat';

type PriceRangeKey = 'all' | 'under2000' | 'from2000to5000' | 'over5000';
type SortKey = 'featured' | 'newest' | 'priceAsc' | 'priceDesc' | 'fastest';

export function CollectionClient({
  initialProducts,
}: {
  initialProducts: Product[];
}) {
  const t = useTranslations('collection');
  const tHome = useTranslations('home');
  const tDest = useTranslations('destinations');
  const {
    locale,
    currency,
    currencyReady,
    rates,
    destination,
    setDestination,
    user,
    authReady,
  } = useStore();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(false);
  const [draftMode, setDraftMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [materialFilter, setMaterialFilter] = useState<string>('all');
  const [roomFilter, setRoomFilter] = useState<string>('all');
  const [sizeFilter, setSizeFilter] = useState<string>('all');
  const [colorFilter, setColorFilter] = useState<string>('all');
  const [priceFilter, setPriceFilter] = useState<PriceRangeKey>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const isAdmin =
    Boolean(user) &&
    user?.emailVerified === true &&
    user?.email?.toLowerCase() === ADMIN_ALLOWLIST_EMAIL.toLowerCase();

  const loadCollection = () => {
    setLoading(true);
    setFetchError(false);
    return listLiveProducts()
      .then((items) => {
        setProducts(items);
      })
      .catch((err) => {
        console.error('Collection load failed:', err);
        if (products.length === 0) setFetchError(true);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const cat = params.get('category');
      if (cat) setCategoryFilter(cat);
      const q = params.get('q');
      if (q) setSearchQuery(q);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    const wantsPreview =
      typeof window !== 'undefined' &&
      (new URLSearchParams(window.location.search).get('preview') === 'drafts' ||
        localStorage.getItem('maat_preview_drafts') === '1' ||
        sessionStorage.getItem('maat_preview_drafts') === '1');
    if (wantsPreview && isAdmin) {
      setDraftMode(true);
      setLoading(true);
      void adminListAllProducts()
        .then((items) => setProducts(items.filter((p) => p.status !== 'archived')))
        .catch((err) => console.error('Admin draft preview failed:', err))
        .finally(() => setLoading(false));
    } else {
      setDraftMode(false);
      if (initialProducts.length === 0) {
        void loadCollection();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isAdmin]);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean))),
    [products],
  );
  const materials = useMemo(() => {
    const materialLabelsAr: Record<string, string> = {
      Limestone: 'الحجر الجيري',
      Alabaster: 'الألباستر',
      Brass: 'النحاس الأصفر',
      Linen: 'الكتان',
      Stoneware: 'الخزف الحجري',
      Travertine: 'الترافرتين',
    };
    const seen = new Map<string, string>();
    for (const p of products) {
      const value = p.materialGroup || p.material?.[locale] || '';
      if (!value || seen.has(value)) continue;
      const label =
        locale === 'ar'
          ? (materialLabelsAr[value] ?? p.material?.ar ?? value)
          : value;
      seen.set(value, label);
    }
    return Array.from(seen.entries()).map(([value, label]) => ({
      value,
      label,
    }));
  }, [products, locale]);
  const rooms = useMemo(
    () =>
      Array.from(
        new Set(products.map((p) => p.room?.[locale] ?? '').filter(Boolean)),
      ),
    [products, locale],
  );
  const sizes = useMemo(
    () =>
      Array.from(
        new Set(
          products.flatMap((p) => p.variants.map((v) => v.size).filter(Boolean)),
        ),
      ),
    [products],
  );
  const colors = useMemo(
    () =>
      Array.from(
        new Set(
          products.flatMap((p) =>
            p.variants.map((v) => v.color).filter(Boolean),
          ),
        ),
      ),
    [products],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = products.filter((p) => {
      if (q) {
        const haystack = [
          p.title.ar,
          p.title.en,
          p.description.ar,
          p.description.en,
          p.category,
          p.materialGroup ?? '',
          p.material?.ar ?? '',
          p.material?.en ?? '',
          p.room?.ar ?? '',
          p.room?.en ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (materialFilter !== 'all') {
        const matValue = p.materialGroup || p.material?.[locale] || '';
        if (matValue !== materialFilter) return false;
      }
      if (roomFilter !== 'all' && (p.room?.[locale] ?? '') !== roomFilter) {
        return false;
      }
      if (
        sizeFilter !== 'all' &&
        !p.variants.some((v) => v.size === sizeFilter)
      ) {
        return false;
      }
      if (
        colorFilter !== 'all' &&
        !p.variants.some((v) => v.color === colorFilter)
      ) {
        return false;
      }
      if (priceFilter === 'under2000' && p.priceEgp >= 2000) return false;
      if (
        priceFilter === 'from2000to5000' &&
        (p.priceEgp < 2000 || p.priceEgp > 5000)
      ) {
        return false;
      }
      if (priceFilter === 'over5000' && p.priceEgp <= 5000) return false;
      if (
        inStockOnly &&
        p.variants.length > 0 &&
        !p.variants.some((v) => v.stock > 0)
      ) {
        return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'priceAsc') return a.priceEgp - b.priceEgp;
      if (sortBy === 'priceDesc') return b.priceEgp - a.priceEgp;
      if (sortBy === 'fastest') return a.deliveryMaxDays - b.deliveryMaxDays;
      if (sortBy === 'newest') {
        return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
      }
      return (a.featuredRank ?? 999) - (b.featuredRank ?? 999);
    });
  }, [
    products,
    searchQuery,
    categoryFilter,
    materialFilter,
    roomFilter,
    sizeFilter,
    colorFilter,
    priceFilter,
    inStockOnly,
    sortBy,
    locale,
  ]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    categoryFilter !== 'all' ||
    materialFilter !== 'all' ||
    roomFilter !== 'all' ||
    sizeFilter !== 'all' ||
    colorFilter !== 'all' ||
    priceFilter !== 'all' ||
    inStockOnly;

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-10 sm:py-14 space-y-10">
      {draftMode && (
        <div className="bg-[#171614] text-[#F6F2EA] text-[12px] px-4 py-2 text-center">
          {locale === 'ar'
            ? 'وضع معاينة المسودات (للمسؤول فقط)'
            : 'Draft preview mode (admin only)'}
        </div>
      )}

      {!(!loading && !fetchError && products.length === 0) && (
        <div className="border-b border-[rgba(23,22,20,0.14)] pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-display text-[32px] font-normal text-[#171614]">
              {t('title')}
            </h1>
            <p className="text-[14px] text-[#5A554C] max-w-[54ch]">
              {t('subtitle')}
            </p>
          </div>
          {!loading && !fetchError && products.length > 0 && (
            <p className="text-[13px] text-[#5A554C] tabular-nums">
              {t('itemsCount', { count: formatNumber(filtered.length, locale) })}
            </p>
          )}
        </div>
      )}

      {!loading && !fetchError && products.length > 0 && (
        <>
          {/* Mobile sticky Filter & Sort bar */}
          <div className="md:hidden sticky top-0 z-20 bg-[#F6F2EA] border-b border-[rgba(23,22,20,0.14)] py-2.5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              className="min-h-[40px] px-4 border border-[#171614] text-[13px] text-[#171614] cursor-pointer"
            >
              {t('filterSheetTitle')}
            </button>
            <label className="flex items-center gap-2 text-[13px]">
              <span className="sr-only">{t('sortLabel')}</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="min-h-[40px] px-2 bg-transparent border-0 border-b border-[rgba(23,22,20,0.22)] text-[#171614]"
              >
                <option value="featured">{t('sortFeatured')}</option>
                <option value="newest">{t('sortNewest')}</option>
                <option value="priceAsc">{t('sortPriceAsc')}</option>
                <option value="priceDesc">{t('sortPriceDesc')}</option>
                <option value="fastest">{t('sortFastest')}</option>
              </select>
            </label>
          </div>

          {/* Desktop / Tablet filter grid */}
          <div className="hidden md:block space-y-5 pb-6 border-b border-[rgba(23,22,20,0.14)]">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
              <label className="md:col-span-5 block space-y-1.5 text-[13px]">
                <span className="text-[#5A554C]">{t('searchLabel')}</span>
                <div className="relative flex items-center border-b border-[rgba(23,22,20,0.22)] focus-within:border-[#785A32]">
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden="true"
                    className="text-[#5A554C] shrink-0"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-3.5-3.5" />
                  </svg>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('searchPlaceholder')}
                    className="w-full h-11 px-3 bg-transparent border-0 focus:outline-none text-[#171614]"
                  />
                </div>
              </label>

              <label className="md:col-span-4 block space-y-1.5 text-[13px]">
                <span className="text-[#5A554C]">{t('filterDestination')}</span>
                <select
                  value={destination}
                  onChange={(e) =>
                    setDestination(e.target.value as DestinationCountry)
                  }
                  className="w-full h-11 px-1 bg-transparent border-0 border-b border-[rgba(23,22,20,0.22)] focus:border-[#785A32] focus:outline-none text-[#171614]"
                >
                  {SHORTEST_MARKETS_FIRST.map((d) => (
                    <option key={d} value={d}>
                      {tDest(d)}
                      {currencyReady
                        ? ` (${formatMoney(calculateShippingEgp(d), currency, locale, rates)})`
                        : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label className="md:col-span-3 block space-y-1.5 text-[13px]">
                <span className="text-[#5A554C]">{t('sortLabel')}</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="w-full h-11 px-1 bg-transparent border-0 border-b border-[rgba(23,22,20,0.22)] focus:border-[#785A32] focus:outline-none text-[#171614]"
                >
                  <option value="featured">{t('sortFeatured')}</option>
                  <option value="newest">{t('sortNewest')}</option>
                  <option value="priceAsc">{t('sortPriceAsc')}</option>
                  <option value="priceDesc">{t('sortPriceDesc')}</option>
                  <option value="fastest">{t('sortFastest')}</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-5 items-end">
              <label className="block space-y-1.5 text-[13px]">
                <span className="text-[#5A554C]">{t('filterMaterial')}</span>
                <select
                  value={materialFilter}
                  onChange={(e) => setMaterialFilter(e.target.value)}
                  className="w-full h-11 px-1 bg-transparent border-0 border-b border-[rgba(23,22,20,0.22)] focus:border-[#785A32] focus:outline-none text-[#171614]"
                >
                  <option value="all">{t('all')}</option>
                  {materials.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-[13px]">
                <span className="text-[#5A554C]">{t('filterRoom')}</span>
                <select
                  value={roomFilter}
                  onChange={(e) => setRoomFilter(e.target.value)}
                  className="w-full h-11 px-1 bg-transparent border-0 border-b border-[rgba(23,22,20,0.22)] focus:border-[#785A32] focus:outline-none text-[#171614]"
                >
                  <option value="all">{t('all')}</option>
                  {rooms.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-[13px]">
                <span className="text-[#5A554C]">{t('filterCategory')}</span>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full h-11 px-1 bg-transparent border-0 border-b border-[rgba(23,22,20,0.22)] focus:border-[#785A32] focus:outline-none text-[#171614]"
                >
                  <option value="all">{t('all')}</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-[13px]">
                <span className="text-[#5A554C]">{t('filterPrice')}</span>
                <select
                  value={priceFilter}
                  onChange={(e) => setPriceFilter(e.target.value as PriceRangeKey)}
                  className="w-full h-11 px-1 bg-transparent border-0 border-b border-[rgba(23,22,20,0.22)] focus:border-[#785A32] focus:outline-none text-[#171614]"
                >
                  <option value="all">{t('allPrices')}</option>
                  <option value="under2000">{t('under2000')}</option>
                  <option value="from2000to5000">{t('from2000to5000')}</option>
                  <option value="over5000">{t('over5000')}</option>
                </select>
              </label>

              <label className="block space-y-1.5 text-[13px]">
                <span className="text-[#5A554C]">{t('filterSize')}</span>
                <select
                  value={sizeFilter}
                  onChange={(e) => setSizeFilter(e.target.value)}
                  className="w-full h-11 px-1 bg-transparent border-0 border-b border-[rgba(23,22,20,0.22)] focus:border-[#785A32] focus:outline-none text-[#171614]"
                >
                  <option value="all">{t('all')}</option>
                  {sizes.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                aria-pressed={inStockOnly}
                onClick={() => setInStockOnly((v) => !v)}
                className={`h-11 px-2 border-0 border-b text-[13px] flex items-center justify-between cursor-pointer maat-transition ${
                  inStockOnly
                    ? 'border-[#785A32] text-[#785A32]'
                    : 'border-[rgba(23,22,20,0.22)] text-[#5A554C] hover:text-[#171614]'
                }`}
              >
                <span>{t('inStockOnly')}</span>
                <span>{inStockOnly ? '●' : '○'}</span>
              </button>
            </div>
          </div>

          {/* Mobile Bottom Sheet Drawer */}
          {mobileSheetOpen && (
            <div
              role="dialog"
              aria-modal="true"
              className="md:hidden fixed inset-0 z-50 bg-[#171614]/50 flex items-end"
            >
              <div className="w-full max-h-[85vh] overflow-y-auto bg-[#F6F2EA] border-t border-[rgba(23,22,20,0.2)] p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[rgba(23,22,20,0.14)] pb-3">
                  <h2 className="text-[16px] text-[#171614]">
                    {t('filterSheetTitle')} (
                    {t('itemsCount', { count: formatNumber(filtered.length, locale) })}
                    )
                  </h2>
                  <button
                    type="button"
                    onClick={() => setMobileSheetOpen(false)}
                    className="text-[13px] text-[#5A554C] underline cursor-pointer"
                  >
                    {t('applyFilters')}
                  </button>
                </div>

                <label className="block space-y-1 text-[13px]">
                  <span className="text-[#5A554C]">{t('searchLabel')}</span>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('searchPlaceholder')}
                    className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                </label>

                <label className="block space-y-1 text-[13px]">
                  <span className="text-[#5A554C]">{t('filterDestination')}</span>
                  <select
                    value={destination}
                    onChange={(e) =>
                      setDestination(e.target.value as DestinationCountry)
                    }
                    className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  >
                    {SHORTEST_MARKETS_FIRST.map((d) => (
                      <option key={d} value={d}>
                        {tDest(d)}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-3 text-[13px]">
                  <label className="block space-y-1">
                    <span className="text-[#5A554C]">{t('filterMaterial')}</span>
                    <select
                      value={materialFilter}
                      onChange={(e) => setMaterialFilter(e.target.value)}
                      className="w-full h-11 px-2 bg-transparent border border-[rgba(23,22,20,0.22)]"
                    >
                      <option value="all">{t('all')}</option>
                      {materials.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[#5A554C]">{t('filterRoom')}</span>
                    <select
                      value={roomFilter}
                      onChange={(e) => setRoomFilter(e.target.value)}
                      className="w-full h-11 px-2 bg-transparent border border-[rgba(23,22,20,0.22)]"
                    >
                      <option value="all">{t('all')}</option>
                      {rooms.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[#5A554C]">{t('filterCategory')}</span>
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="w-full h-11 px-2 bg-transparent border border-[rgba(23,22,20,0.22)]"
                    >
                      <option value="all">{t('all')}</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[#5A554C]">{t('filterPrice')}</span>
                    <select
                      value={priceFilter}
                      onChange={(e) =>
                        setPriceFilter(e.target.value as PriceRangeKey)
                      }
                      className="w-full h-11 px-2 bg-transparent border border-[rgba(23,22,20,0.22)]"
                    >
                      <option value="all">{t('allPrices')}</option>
                      <option value="under2000">{t('under2000')}</option>
                      <option value="from2000to5000">{t('from2000to5000')}</option>
                      <option value="over5000">{t('over5000')}</option>
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[#5A554C]">{t('filterSize')}</span>
                    <select
                      value={sizeFilter}
                      onChange={(e) => setSizeFilter(e.target.value)}
                      className="w-full h-11 px-2 bg-transparent border border-[rgba(23,22,20,0.22)]"
                    >
                      <option value="all">{t('all')}</option>
                      {sizes.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[#5A554C]">{t('filterColor')}</span>
                    <select
                      value={colorFilter}
                      onChange={(e) => setColorFilter(e.target.value)}
                      className="w-full h-11 px-2 bg-transparent border border-[rgba(23,22,20,0.22)]"
                    >
                      <option value="all">{t('all')}</option>
                      {colors.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <button
                  type="button"
                  aria-pressed={inStockOnly}
                  onClick={() => setInStockOnly((v) => !v)}
                  className="w-full h-11 px-3 border border-[rgba(23,22,20,0.22)] flex items-center justify-between text-[13px] cursor-pointer"
                >
                  <span>{t('inStockOnly')}</span>
                  <span>{inStockOnly ? '●' : '○'}</span>
                </button>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('all');
                      setMaterialFilter('all');
                      setRoomFilter('all');
                      setSizeFilter('all');
                      setColorFilter('all');
                      setPriceFilter('all');
                      setInStockOnly(false);
                    }}
                    className="flex-1 h-12 border border-[rgba(23,22,20,0.22)] text-[13px] cursor-pointer"
                  >
                    {t('resetFilters')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileSheetOpen(false)}
                    className="flex-1 h-12 bg-[#171614] text-[#F6F2EA] text-[13px] cursor-pointer"
                  >
                    {t('applyFilters')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map((n) => (
            <div key={n} className="aspect-[4/5] bg-[#EFEAE0]" />
          ))}
        </div>
      ) : fetchError ? (
        <div className="py-12 space-y-4 max-w-md">
          <p role="alert" className="text-[15px] text-[#5A554C]">
            {t('errorLoad')}
          </p>
          <button
            type="button"
            onClick={() => void loadCollection()}
            className="h-11 px-6 bg-[#171614] text-[#F6F2EA] text-[14px] cursor-pointer"
          >
            {t('retry')}
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="min-h-[58vh] flex flex-col items-center justify-center text-center py-8 space-y-5 max-w-md mx-auto">
          <h1 className="font-display text-[30px] font-normal text-[#171614]">
            {t('title')}
          </h1>
          <p className="text-[15px] leading-[1.7] text-[#5A554C]">
            {t('catalogEmpty')}
          </p>
          <Link
            href="/demand"
            className="inline-flex h-12 px-7 bg-[#171614] text-[#F6F2EA] text-[14px] items-center justify-center"
          >
            {tHome('emptyDemandCta')}
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="min-h-[45vh] flex flex-col items-center justify-center text-center py-10 space-y-5 max-w-md mx-auto">
          <p className="text-[16px] text-[#171614]">{t('empty')}</p>
          <div className="flex flex-wrap justify-center gap-4">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                  setMaterialFilter('all');
                  setRoomFilter('all');
                  setSizeFilter('all');
                  setColorFilter('all');
                  setPriceFilter('all');
                  setInStockOnly(false);
                }}
                className="h-11 px-6 border border-[#171614] text-[13px] cursor-pointer"
              >
                {t('resetFilters')}
              </button>
            )}
            <Link
              href="/demand"
              className="h-11 px-6 bg-[#171614] text-[#F6F2EA] text-[13px] flex items-center"
            >
              {tHome('emptyDemandCta')}
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14">
          {filtered.map((item) => (
            <Link
              key={item.id}
              href={`/collection/${item.slug}`}
              className="group block space-y-3"
            >
              <div className="aspect-[4/5] w-full bg-[#EFEAE0] overflow-hidden">
                <ResilientImage
                  src={item.images[0]}
                  alt={item.title[locale]}
                  className="w-full h-full object-cover maat-transition group-hover:opacity-95"
                />
              </div>
              <div className="space-y-1.5 pt-1">
                <p className="text-[12px] text-[#5A554C]">
                  {[item.room?.[locale], item.dimensions?.[locale]]
                    .filter(Boolean)
                    .join(' · ') || item.category}
                </p>
                <h2 className="text-[18px] font-normal text-[#171614]">
                  {item.title[locale]}
                </h2>
                {item.material?.[locale] && (
                  <p className="text-[13px] text-[#5A554C] truncate">
                    {item.material[locale]}
                  </p>
                )}
                <p className="text-[16px] font-semibold text-[#171614] tabular-nums pt-0.5">
                  <Money amountEgp={item.priceEgp} />
                </p>
                <p
                  className="text-[13px] text-[#785A32]"
                  suppressHydrationWarning
                >
                  {tHome('arrivesBy', {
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
      )}
    </div>
  );
}
