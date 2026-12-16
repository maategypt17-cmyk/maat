'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { ResilientImage } from '@/components/ResilientImage';
import { formatMoney, formatNumber } from '@/lib/currency';
import {
  SHORTEST_MARKETS_FIRST,
  calculatePromisedDeliveryDate,
  calculateShippingEgp,
  formatArrivalDate,
} from '@/lib/delivery';
import type { DestinationCountry } from '@/types/maat';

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
    cart,
    updateCartQty,
    removeFromCart,
  } = useStore();

  const subtotalEgp = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.qty,
    0,
  );
  const shippingEgp =
    cart.length > 0 ? calculateShippingEgp(destination, shippingMethod) : 0;
  const totalEgp = subtotalEgp + shippingEgp;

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
    <div className="mx-auto max-w-[1040px] px-4 sm:px-8 py-10 sm:py-14 space-y-10">
      <h1 className="font-display text-[32px] font-normal text-[#171614] border-b border-[rgba(23,22,20,0.14)] pb-6">
        {t('title')}
      </h1>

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
                        href={`/product/${item.slug}`}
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

                  <p className="text-[13px] text-[#785A32]">
                    {t('arrivesBy', {
                      date: formatArrivalDate(arrival, locale),
                    })}
                  </p>

                  <div className="flex items-center justify-between pt-2">
                    <div className="h-11 border border-[rgba(23,22,20,0.2)] inline-flex items-center gap-4 px-3">
                      <button
                        type="button"
                        aria-label="Decrease"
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
                        aria-label="Increase"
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

          <Link
            href="/checkout"
            className="w-full h-[52px] bg-[#171614] text-[#F6F2EA] text-[15px] flex items-center justify-center maat-transition hover:opacity-90"
          >
            {t('proceedCheckout')}
          </Link>
        </div>
      </div>
    </div>
  );
}
