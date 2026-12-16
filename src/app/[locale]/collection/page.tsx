'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { ResilientImage } from '@/components/ResilientImage';
import { listLiveProducts } from '@/lib/store-service';
import { formatMoney, formatNumber } from '@/lib/currency';
import {
  calculatePromisedDeliveryDate,
  calculateShippingEgp,
  formatArrivalDate,
} from '@/lib/delivery';
import type { DestinationCountry, Product } from '@/types/maat';

const DESTINATIONS: DestinationCountry[] = [
  'EG_CAIRO',
  'EG_OTHER',
  'SA',
  'AE',
  'INTL',
];

export default function CollectionPage() {
  const t = useTranslations('collection');
  const tHome = useTranslations('home');
  const tDest = useTranslations('destinations');
  const { locale, currency, destination, setDestination } = useStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sizeFilter, setSizeFilter] = useState<string>('all');
  const [colorFilter, setColorFilter] = useState<string>('all');

  useEffect(() => {
    let active = true;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const cat = params.get('category');
      if (cat) setCategoryFilter(cat);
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
          products.flatMap((p) => p.variants.map((v) => v.color).filter(Boolean)),
        ),
      ),
    [products],
  );

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (
        sizeFilter !== 'all' &&
        !p.variants.some((v) => v.size === sizeFilter)
      )
        return false;
      if (
        colorFilter !== 'all' &&
        !p.variants.some((v) => v.color === colorFilter)
      )
        return false;
      return true;
    });
  }, [products, categoryFilter, sizeFilter, colorFilter]);

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-10 sm:py-14 space-y-10">
      <div className="border-b border-[rgba(23,22,20,0.14)] pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-[28px] font-normal text-[#171614]">{t('title')}</h1>
          <p className="text-[14px] text-[#5A554C] max-w-[54ch]">
            {t('subtitle')}
          </p>
        </div>
        <p className="text-[13px] text-[#5A554C] tabular-nums">
          {t('itemsCount', { count: formatNumber(filtered.length, locale) })}
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pb-6 border-b border-[rgba(23,22,20,0.14)]">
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

        <label className="block space-y-1.5 text-[13px]">
          <span className="text-[#5A554C]">{t('filterDestination')}</span>
          <select
            value={destination}
            onChange={(e) =>
              setDestination(e.target.value as DestinationCountry)
            }
            className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.2)] text-[#171614]"
          >
            {DESTINATIONS.map((d) => (
              <option key={d} value={d}>
                {tDest(d)} ({formatMoney(calculateShippingEgp(d), currency, locale)})
              </option>
            ))}
          </select>
        </label>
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
            {(categoryFilter !== 'all' ||
              sizeFilter !== 'all' ||
              colorFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setSizeFilter('all');
                  setColorFilter('all');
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
                  {formatMoney(item.priceEgp, currency, locale)}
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
