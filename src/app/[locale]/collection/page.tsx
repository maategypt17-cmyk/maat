'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { ResilientImage } from '@/components/ResilientImage';
import { listLiveProducts } from '@/lib/store-service';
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

export default function CollectionPage() {
  const t = useTranslations('collection');
  const tHome = useTranslations('home');
  const tDest = useTranslations('destinations');
  const { locale, currency, rates, destination, setDestination } = useStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sizeFilter, setSizeFilter] = useState<string>('all');
  const [colorFilter, setColorFilter] = useState<string>('all');
  const [priceFilter, setPriceFilter] = useState<PriceRangeKey>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('featured');

  useEffect(() => {
    let active = true;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const cat = params.get('category');
      if (cat) setCategoryFilter(cat);
      const q = params.get('q');
      if (q) setSearchQuery(q);
    }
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

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean))),
    [products],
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
          p.material?.ar ?? '',
          p.material?.en ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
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
    sizeFilter,
    colorFilter,
    priceFilter,
    inStockOnly,
    sortBy,
  ]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    categoryFilter !== 'all' ||
    sizeFilter !== 'all' ||
    colorFilter !== 'all' ||
    priceFilter !== 'all' ||
    inStockOnly;

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-10 sm:py-14 space-y-10">
      <div className="border-b border-[rgba(23,22,20,0.14)] pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-display text-[32px] font-normal text-[#171614]">
            {t('title')}
          </h1>
          <p className="text-[14px] text-[#5A554C] max-w-[54ch]">
            {t('subtitle')}
          </p>
        </div>
        <p className="text-[13px] text-[#5A554C] tabular-nums">
          {t('itemsCount', { count: formatNumber(filtered.length, locale) })}
        </p>
      </div>

      {/* Search & Filters */}
      <div className="space-y-4 pb-6 border-b border-[rgba(23,22,20,0.14)]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <label className="md:col-span-5 block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('searchLabel')}</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.2)] text-[#171614]"
            />
          </label>

          <label className="md:col-span-4 block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('filterDestination')}</span>
            <select
              value={destination}
              onChange={(e) =>
                setDestination(e.target.value as DestinationCountry)
              }
              className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.2)] text-[#171614]"
            >
              {SHORTEST_MARKETS_FIRST.map((d) => (
                <option key={d} value={d}>
                  {tDest(d)} (
                  {formatMoney(calculateShippingEgp(d), currency, locale, rates)})
                </option>
              ))}
            </select>
          </label>

          <label className="md:col-span-3 block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('sortLabel')}</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.2)] text-[#171614]"
            >
              <option value="featured">{t('sortFeatured')}</option>
              <option value="newest">{t('sortNewest')}</option>
              <option value="priceAsc">{t('sortPriceAsc')}</option>
              <option value="priceDesc">{t('sortPriceDesc')}</option>
              <option value="fastest">{t('sortFastest')}</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <label className="block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('filterCategory')}</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.2)] text-[#171614]"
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
              className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.2)] text-[#171614]"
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
              className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.2)] text-[#171614]"
            >
              <option value="all">{t('all')}</option>
              {sizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('filterColor')}</span>
            <select
              value={colorFilter}
              onChange={(e) => setColorFilter(e.target.value)}
              className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.2)] text-[#171614]"
            >
              <option value="all">{t('all')}</option>
              {colors.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="h-11 px-3 border border-[rgba(23,22,20,0.2)] flex items-center justify-between gap-2 text-[13px] cursor-pointer">
            <span className="text-[#171614]">{t('inStockOnly')}</span>
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
            />
          </label>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map((n) => (
            <div key={n} className="aspect-[4/5] bg-[#EFEAE0]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 space-y-5 max-w-md">
          <p className="text-[16px] text-[#171614]">{t('empty')}</p>
          <div className="flex flex-wrap gap-4">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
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
                <p className="text-[12px] text-[#5A554C]">{item.category}</p>
                <h2 className="text-[18px] font-normal text-[#171614]">
                  {item.title[locale]}
                </h2>
                <p className="text-[16px] font-semibold text-[#171614] tabular-nums">
                  {formatMoney(item.priceEgp, currency, locale, rates)}
                </p>
                <p className="text-[13px] text-[#785A32]">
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
