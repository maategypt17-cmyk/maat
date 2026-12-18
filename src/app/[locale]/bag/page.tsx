'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { ResilientImage } from '@/components/ResilientImage';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import { listLiveProducts } from '@/lib/store-service';
import { formatMoney, formatNumber } from '@/lib/currency';
import {
  SHORTEST_MARKETS_FIRST,
  calculateEffectiveShippingEgp,
  calculatePromisedDeliveryDate,
  formatArrivalDate,
} from '@/lib/delivery';
import type { DestinationCountry, Product } from '@/types/maat';

export default function BagPage() {
  const t = useTranslations('bag');
  const tDest = useTranslations('destinations');
  const {
    locale,
    currency,
    rates,
    rateSource,
    destination,
    setDestination,
    shippingMethod,
    settings,
    cart,
    updateCartQty,
    removeFromCart,
  } = useStore();

  const [liveCatalog, setLiveCatalog] = useState<Product[]>([]);

  useEffect(() => {
    void listLiveProducts()
      .then((items) => setLiveCatalog(items))
      .catch((err) => console.error('Bag live catalog check failed:', err));
  }, []);

  const stockWarnings = useMemo(() => {
    if (liveCatalog.length === 0) return [];
    const warnings: Array<{ key: string; message: string; isOut: boolean }> = [];
    for (const item of cart) {
      const prod = liveCatalog.find((p) => p.id === item.productId || p.slug === item.slug);
      if (!prod) continue;
      const variant = prod.variants.find((v) => v.id === item.variantId) ?? prod.variants[0];
      if (!variant) continue;
      if (variant.stock <= 0) {
        warnings.push({
          key: `${item.productId}-${item.variantId}`,
          message: t('outOfStockWarning', { title: item.title[locale] }),
          isOut: true,
        });
      } else if (item.qty > variant.stock) {
        warnings.push({
          key: `${item.productId}-${item.variantId}`,
          message: t('stockReducedWarning', {
            title: item.title[locale],
            count: formatNumber(variant.stock, locale),
          }),
          isOut: false,
        });
      }
    }
    return warnings;
  }, [liveCatalog, cart, locale, t]);

  const hasOutOfStockItem = stockWarnings.some((w) => w.isOut);

  const suggestions = useMemo(() => {
    if (liveCatalog.length === 0) return [];
    const bagProductIds = new Set(cart.map((c) => c.productId));
    return liveCatalog.filter((p) => !bagProductIds.has(p.id)).slice(0, 3);
  }, [liveCatalog, cart]);

  const subtotalEgp = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.qty,
    0,
  );
  const threshold = settings.freeShippingThresholdEgp;
  const isEgypt = destination.startsWith('EG');
  const remainingForFree = Math.max(0, threshold - subtotalEgp);
  const freeProgressPct =
    threshold > 0 ? Math.min(100, Math.round((subtotalEgp / threshold) * 100)) : 100;

  const shippingEgp =
    cart.length > 0
      ? calculateEffectiveShippingEgp(destination, shippingMethod, subtotalEgp, threshold)
      : 0;
  const totalEgp = subtotalEgp + shippingEgp;

  const bagMaxMinDays =
    cart.length > 0 ? Math.max(...cart.map((i) => i.deliveryMinDays), 1) : 2;
  const bagMaxMaxDays =
    cart.length > 0 ? Math.max(...cart.map((i) => i.deliveryMaxDays), 1) : 4;
  const bagEstimatedArrival = calculatePromisedDeliveryDate(
    bagMaxMinDays,
    bagMaxMaxDays,
    destination,
    new Date(),
    shippingMethod,
  );

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-[760px] px-4 sm:px-8 py-20 space-y-6">
        <h1 className="font-display text-[28px] font-normal text-[#171614]">
          {t('emptyTitle')}
        </h1>
        <p className="text-[15px] text-[#5A554C]">{t('emptyBody')}</p>
        <Link
          href="/collection"
          className="inline-flex h-[52px] px-8 bg-[#171614] text-[#F6F2EA] text-[14px] items-center"
        >
          {t('browseCollection')}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1040px] px-4 sm:px-8 py-10 sm:py-14 space-y-12">
      <h1 className="font-display text-[32px] font-normal text-[#171614] border-b border-[rgba(23,22,20,0.14)] pb-6">
        {t('title')}
      </h1>

      {stockWarnings.length > 0 && (
        <div
          role="alert"
          className="border border-[#8B2E2E] bg-[#EFEAE0] p-4 space-y-1 text-[13px] text-[#8B2E2E]"
        >
          {stockWarnings.map((w) => (
            <p key={w.key}>{w.message}</p>
          ))}
        </div>
      )}

      {isEgypt && threshold > 0 && (
        <div className="space-y-2 border-b border-[rgba(23,22,20,0.12)] pb-5">
          <p className="text-[13px] text-[#785A32]">
            {remainingForFree === 0
              ? t('freeShippingUnlocked')
              : t('freeShippingProgress', {
                  amount: formatMoney(remainingForFree, currency, locale, rates),
                })}
          </p>
          <div className="w-full h-1 bg-[#EFEAE0] overflow-hidden">
            <div
              className="h-full bg-[#785A32] maat-transition"
              style={{ width: `${freeProgressPct}%` }}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-7 divide-y divide-[rgba(23,22,20,0.14)]">
          {cart.map((item) => {
            const arrival = calculatePromisedDeliveryDate(
              item.deliveryMinDays,
              item.deliveryMaxDays,
              destination,
              new Date(),
              shippingMethod,
            );
            return (
              <div
                key={`${item.productId}-${item.variantId}`}
                className="py-6 flex gap-5"
              >
                <div className="w-24 aspect-[4/5] bg-[#EFEAE0] shrink-0 overflow-hidden">
                  <ResilientImage
                    src={item.image}
                    alt={item.title[locale]}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        href={`/collection/${item.slug}`}
                        className="text-[16px] text-[#171614] hover:underline"
                      >
                        {item.title[locale]}
                      </Link>
                      <p className="text-[13px] text-[#5A554C]">
                        {item.variantLabel[locale]}
                      </p>
                    </div>
                    <p className="text-[15px] font-semibold text-[#171614] tabular-nums">
                      {formatMoney(
                        item.unitPrice * item.qty,
                        currency,
                        locale,
                        rates,
                      )}
                    </p>
                  </div>

                  <p className="text-[13px] text-[#785A32]" suppressHydrationWarning>
                    {t('arrivesBy', {
                      date: formatArrivalDate(arrival, locale),
                    })}
                  </p>

                  <div className="flex items-center justify-between pt-2">
                    <div className="h-11 border border-[rgba(23,22,20,0.2)] inline-flex items-center gap-4 px-3">
                      <button
                        type="button"
                        aria-label={t('decreaseQty')}
                        onClick={() =>
                          updateCartQty(
                            item.productId,
                            item.variantId,
                            item.qty - 1,
                          )
                        }
                        className="w-8 h-8 cursor-pointer"
                      >
                        −
                      </button>
                      <span className="text-[13px] tabular-nums">
                        {formatNumber(item.qty, locale)}
                      </span>
                      <button
                        type="button"
                        aria-label={t('increaseQty')}
                        onClick={() =>
                          updateCartQty(
                            item.productId,
                            item.variantId,
                            item.qty + 1,
                          )
                        }
                        className="w-8 h-8 cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        removeFromCart(item.productId, item.variantId)
                      }
                      className="min-h-[40px] text-[13px] text-[#5A554C] hover:text-[#171614] cursor-pointer"
                    >
                      {t('remove')}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-5 border border-[rgba(23,22,20,0.14)] p-6 space-y-5">
          <label className="block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('destination')}</span>
            <select
              value={destination}
              onChange={(e) =>
                setDestination(e.target.value as DestinationCountry)
              }
              className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[#171614]"
            >
              {SHORTEST_MARKETS_FIRST.map((d) => (
                <option key={d} value={d}>
                  {tDest(d)}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-3 border-t border-[rgba(23,22,20,0.14)] pt-4 text-[14px]">
            <div className="flex justify-between">
              <span className="text-[#5A554C]">{t('subtotal')}</span>
              <span className="tabular-nums font-semibold">
                {formatMoney(subtotalEgp, currency, locale, rates)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A554C]">{t('shipping')}</span>
              <span className="tabular-nums">
                {formatMoney(shippingEgp, currency, locale, rates)}
              </span>
            </div>
            <p className="text-[13px] text-[#785A32]" suppressHydrationWarning>
              {t('estimatedArrival', {
                date: formatArrivalDate(bagEstimatedArrival, locale),
              })}
            </p>
            <div className="flex justify-between border-t border-[rgba(23,22,20,0.14)] pt-3 text-[16px]">
              <span>{t('total')}</span>
              <span className="font-semibold tabular-nums">
                {formatMoney(totalEgp, currency, locale, rates)}
              </span>
            </div>
          </div>

          <p className="text-[12px] text-[#5A554C]">{t('settlementNote')}</p>
          {currency !== 'EGP' && (
            <p className="text-[12px] text-[#785A32]">
              {rateSource === 'live_fx'
                ? t('rateSourceLive')
                : t('rateSourceFallback')}
            </p>
          )}

          {hasOutOfStockItem ? (
            <button
              type="button"
              disabled
              className="w-full h-[52px] bg-[#171614] text-[#F6F2EA] text-[15px] opacity-40 cursor-not-allowed"
            >
              {t('proceedCheckout')}
            </button>
          ) : (
            <Link
              href="/checkout"
              className="w-full h-[52px] bg-[#171614] text-[#F6F2EA] text-[15px] flex items-center justify-center maat-transition hover:opacity-90"
            >
              {t('proceedCheckout')}
            </Link>
          )}

          <WhatsAppButton label={t('whatsappHelp')} className="w-full" />
        </div>
      </div>

      {suggestions.length > 0 && (
        <section className="border-t border-[rgba(23,22,20,0.14)] pt-12 space-y-6">
          <h2 className="font-display text-[24px] font-normal text-[#171614]">
            {t('completeTheLook')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {suggestions.map((item) => (
              <Link
                key={item.id}
                href={`/collection/${item.slug}`}
                className="group block space-y-2.5"
              >
                <div className="aspect-[4/5] bg-[#EFEAE0] overflow-hidden">
                  <ResilientImage
                    src={item.images[0]}
                    alt={item.title[locale]}
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="w-full h-full object-cover group-hover:opacity-95 maat-transition"
                  />
                </div>
                <p className="text-[15px] text-[#171614]">{item.title[locale]}</p>
                <p className="text-[14px] font-semibold text-[#171614] tabular-nums">
                  {formatMoney(item.priceEgp, currency, locale, rates)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
