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
      ? calculateEffectiveShippingEgp(
          destination,
          shippingMethod,
          subtotalEgp,
          threshold,
          settings.shippingRatesEgp,
          settings.expressSurchargeEgp,
        )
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
      <div className="mx-auto max-w-[760px] px-4 sm:px-8 py-24 space-y-6">
        <h1 className="font-display text-[32px] sm:text-[40px] font-normal text-green leading-[1.15]">
          {t('emptyTitle')}
        </h1>
        <p className="text-[16px] text-muted max-w-[60ch]">{t('emptyBody')}</p>
        <Link
          href="/collection"
          className="maat-btn-primary inline-flex px-8 text-[14px] items-center"
        >
          {t('browseCollection')}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1160px] px-4 sm:px-8 py-12 sm:py-20 space-y-14">
      <h1 className="font-display text-[34px] sm:text-[44px] font-normal text-green leading-[1.15] border-b border-line pb-6">
        {t('title')}
      </h1>

      {stockWarnings.length > 0 && (
        <div
          role="alert"
          className="border-t border-b border-gold py-4 space-y-1.5 text-[14px] text-ink"
        >
          {stockWarnings.map((w) => (
            <p key={w.key}>{w.message}</p>
          ))}
        </div>
      )}

      {isEgypt && threshold > 0 && (
        <div className="space-y-2.5 border-b border-line pb-6">
          <p className="text-[14px] text-gold">
            {remainingForFree === 0
              ? t('freeShippingUnlocked')
              : t('freeShippingProgress', {
                  amount: formatMoney(remainingForFree, currency, locale, rates),
                })}
          </p>
          <div className="w-full h-px bg-line overflow-hidden">
            <div
              className="h-full bg-gold maat-transition"
              style={{ width: `${freeProgressPct}%` }}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-7 divide-y divide-line">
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
                className="py-7 flex gap-6"
              >
                <div className="w-24 aspect-[3/4] bg-line/40 shrink-0 overflow-hidden">
                  <ResilientImage
                    src={item.image}
                    alt={item.title[locale]}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 space-y-2.5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        href={`/collection/${item.slug}`}
                        className="font-display text-[20px] font-normal text-green hover:text-gold maat-transition"
                      >
                        {item.title[locale]}
                      </Link>
                      <p className="text-[14px] text-muted mt-0.5">
                        {item.variantLabel[locale]}
                      </p>
                    </div>
                    <p className="text-[16px] text-green tabular-nums whitespace-nowrap">
                      {formatMoney(
                        item.unitPrice * item.qty,
                        currency,
                        locale,
                        rates,
                      )}
                    </p>
                  </div>

                  <p className="text-[13px] text-gold" suppressHydrationWarning>
                    {t('arrivesBy', {
                      date: formatArrivalDate(arrival, locale),
                    })}
                  </p>

                  <div className="flex items-center justify-between pt-2">
                    <div className="h-11 border border-line inline-flex items-center gap-4 px-3">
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
                        className="w-8 h-8 text-green hover:text-gold maat-transition cursor-pointer"
                      >
                        −
                      </button>
                      <span className="text-[14px] text-ink tabular-nums">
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
                        className="w-8 h-8 text-green hover:text-gold maat-transition cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        removeFromCart(item.productId, item.variantId)
                      }
                      className="min-h-[40px] text-[14px] text-muted hover:text-gold maat-transition cursor-pointer"
                    >
                      {t('remove')}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-5 border-t border-gold pt-8 lg:pt-0 lg:border-t-0 lg:border-s lg:border-line lg:ps-10 space-y-6">
          <label className="block space-y-2 text-[14px]">
            <span className="text-muted">{t('destination')}</span>
            <select
              value={destination}
              onChange={(e) =>
                setDestination(e.target.value as DestinationCountry)
              }
              className="maat-input bg-ivory text-ink"
            >
              {SHORTEST_MARKETS_FIRST.map((d) => (
                <option key={d} value={d}>
                  {tDest(d)}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-3 border-t border-line pt-5 text-[15px]">
            <div className="flex justify-between gap-4">
              <span className="text-muted">{t('subtotal')}</span>
              <span className="tabular-nums text-green whitespace-nowrap">
                {formatMoney(subtotalEgp, currency, locale, rates)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted">{t('shipping')}</span>
              <span className="tabular-nums text-ink whitespace-nowrap">
                {formatMoney(shippingEgp, currency, locale, rates)}
              </span>
            </div>
            <p className="text-[13px] text-gold" suppressHydrationWarning>
              {t('estimatedArrival', {
                date: formatArrivalDate(bagEstimatedArrival, locale),
              })}
            </p>
            <div className="flex justify-between gap-4 border-t border-line pt-4 text-[18px]">
              <span className="text-green">{t('total')}</span>
              <span className="text-green tabular-nums whitespace-nowrap">
                {formatMoney(totalEgp, currency, locale, rates)}
              </span>
            </div>
          </div>

          <p className="text-[13px] text-muted">{t('settlementNote')}</p>
          <p className="text-[13px] text-ink border-s-2 border-gold ps-3">
            {t('giftPackagingNote')}
          </p>
          {currency !== 'EGP' && (
            <p className="text-[13px] text-gold">
              {rateSource === 'live_fx'
                ? t('rateSourceLive')
                : t('rateSourceFallback')}
            </p>
          )}

          {hasOutOfStockItem ? (
            <button
              type="button"
              disabled
              className="maat-btn-primary w-full text-[15px] opacity-40 cursor-not-allowed"
            >
              {t('proceedCheckout')}
            </button>
          ) : (
            <Link
              href="/checkout"
              className="maat-btn-primary w-full text-[15px] flex items-center justify-center"
            >
              {t('proceedCheckout')}
            </Link>
          )}

          <div className="space-y-2.5">
            <WhatsAppButton
              label={t('whatsappHelp')}
              message={
                locale === 'ar'
                  ? `مرحباً ماعت، أود الاستفسار عن حقيبتي: ${cart
                      .map((i) => `${i.title.ar} (×${i.qty})`)
                      .join('، ')} — الإجمالي التقديري: ${formatMoney(
                      totalEgp,
                      currency,
                      locale,
                      rates,
                    )}`
                  : `Hello MAAT, I have a question about my bag: ${cart
                      .map((i) => `${i.title.en} (×${i.qty})`)
                      .join(', ')} — Estimated total: ${formatMoney(
                      totalEgp,
                      currency,
                      locale,
                      rates,
                    )}`
              }
              className="w-full"
            />
            {settings.supportEmail && (
              <a
                href={`mailto:${settings.supportEmail}?subject=${encodeURIComponent(
                  locale === 'ar' ? 'استفسار عن حقيبة ماعت' : 'MAAT bag inquiry',
                )}`}
                className="w-full inline-flex min-h-[44px] items-center justify-center px-6 text-[14px] maat-btn-secondary"
              >
                {t('emailSupport')} · {settings.supportEmail}
              </a>
            )}
          </div>
        </div>
      </div>

      {suggestions.length > 0 && (
        <section className="border-t border-line pt-16 space-y-8">
          <h2 className="font-display text-[28px] sm:text-[32px] font-normal text-green">
            {t('completeTheLook')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {suggestions.map((item) => (
              <Link
                key={item.id}
                href={`/collection/${item.slug}`}
                className="group block space-y-3"
              >
                <div className="aspect-[3/4] bg-line/40 overflow-hidden">
                  <ResilientImage
                    src={item.images[0]}
                    alt={item.title[locale]}
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="w-full h-full object-cover maat-transition group-hover:brightness-[1.04]"
                  />
                </div>
                <p className="font-display text-[18px] text-green">
                  <span className="maat-product-name">{item.title[locale]}</span>
                </p>
                <p className="text-[15px] text-green tabular-nums whitespace-nowrap">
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
