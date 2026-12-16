'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { createOrderAtomic } from '@/lib/store-service';
import { convertFromEgp, formatMoney } from '@/lib/currency';
import {
  calculateCodFeeEgp,
  calculatePromisedDeliveryDate,
  calculateShippingEgp,
  formatArrivalDate,
  isCodEligible,
} from '@/lib/delivery';
import type { DestinationCountry } from '@/types/maat';

const DESTINATIONS: DestinationCountry[] = [
  'EG_CAIRO',
  'EG_OTHER',
  'SA',
  'AE',
  'INTL',
];

export default function CheckoutPage() {
  const t = useTranslations('checkout');
  const tDest = useTranslations('destinations');
  const router = useRouter();
  const {
    locale,
    currency,
    destination,
    setDestination,
    cart,
    clearCart,
  } = useStore();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [governorate, setGovernorate] = useState('Cairo');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'card'>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Stable client idempotency key per checkout session prevents duplicate orders on double-submit
  const idempotencyKeyRef = useRef<string>('');
  useEffect(() => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `maat-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
    }
  }, []);

  const codAllowed = isCodEligible(destination);
  const effectivePaymentMethod: 'cod' | 'card' = codAllowed
    ? paymentMethod
    : 'card';

  const subtotalEgp = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.qty,
    0,
  );
  const shippingEgp = calculateShippingEgp(destination);
  const codFeeEgp = calculateCodFeeEgp(destination, effectivePaymentMethod);
  const totalEgp = subtotalEgp + shippingEgp + codFeeEgp;

  const promisedDate =
    cart.length > 0
      ? calculatePromisedDeliveryDate(
          Math.max(...cart.map((i) => i.deliveryMinDays)),
          Math.max(...cart.map((i) => i.deliveryMaxDays)),
          destination,
        )
      : new Date();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || cart.length === 0) return;

    setSubmitting(true);
    setErrorMsg('');
    try {
      const result = await createOrderAtomic({
        idempotencyKey: idempotencyKeyRef.current,
        locale,
        displayCurrency: currency,
        displayTotal: convertFromEgp(totalEgp, currency),
        destinationCountry: destination,
        items: cart,
        customer: {
          name,
          phone,
          address,
          city: city || governorate,
          governorate,
        },
        paymentMethod: effectivePaymentMethod,
      });
      clearCart();
      router.push(`/confirmation/${encodeURIComponent(result.orderNumber)}`);
    } catch (err) {
      console.error(err);
      setErrorMsg(t('errorGeneric'));
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-[720px] px-4 sm:px-8 py-20 space-y-6">
        <h1 className="text-[24px] font-normal">{t('title')}</h1>
        <p className="text-[15px] text-[#5A554C]">{t('emptyBag')}</p>
        <Link
          href="/collection"
          className="inline-flex h-12 px-6 bg-[#171614] text-[#F6F2EA] text-[14px] items-center"
        >
          {locale === 'ar' ? 'تصفح المجموعة' : 'Browse collection'}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[960px] px-4 sm:px-8 py-10 sm:py-14">
      <div className="border-b border-[rgba(23,22,20,0.14)] pb-6 mb-10 space-y-2">
        <h1 className="text-[28px] font-normal text-[#171614]">{t('title')}</h1>
        <p className="text-[14px] text-[#5A554C]">{t('subtitle')}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start"
      >
        <div className="lg:col-span-7 space-y-5">
          <label className="block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('name')}</span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
            />
          </label>

          <label className="block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('phone')}</span>
            <input
              type="tel"
              required
              minLength={6}
              maxLength={40}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
            />
          </label>

          <label className="block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('address')}</span>
            <input
              type="text"
              required
              minLength={4}
              maxLength={400}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-[13px]">
              <span className="text-[#5A554C]">{t('city')}</span>
              <input
                type="text"
                required
                maxLength={100}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
              />
            </label>

            <label className="block space-y-1.5 text-[13px]">
              <span className="text-[#5A554C]">{t('destination')}</span>
              <select
                value={destination}
                onChange={(e) => {
                  const next = e.target.value as DestinationCountry;
                  setDestination(next);
                  setGovernorate(tDest(next));
                }}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[14px] text-[#171614]"
              >
                {DESTINATIONS.map((d) => (
                  <option key={d} value={d}>
                    {tDest(d)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Payment Method: COD and Card both visible */}
          <div className="pt-4 space-y-3 border-t border-[rgba(23,22,20,0.14)]">
            <span className="block text-[14px] text-[#171614]">
              {t('paymentMethod')}
            </span>

            <label
              className={`flex items-center justify-between p-4 border cursor-pointer ${
                effectivePaymentMethod === 'cod'
                  ? 'border-[#171614]'
                  : 'border-[rgba(23,22,20,0.2)]'
              } ${!codAllowed ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span className="text-[14px] text-[#171614]">{t('cod')}</span>
              <input
                type="radio"
                name="paymentMethod"
                value="cod"
                disabled={!codAllowed}
                checked={effectivePaymentMethod === 'cod'}
                onChange={() => setPaymentMethod('cod')}
              />
            </label>
            {!codAllowed && (
              <p className="text-[12px] text-[#5A554C]">
                {t('codUnavailable')}
              </p>
            )}

            <label
              className={`flex items-center justify-between p-4 border cursor-pointer ${
                effectivePaymentMethod === 'card'
                  ? 'border-[#171614]'
                  : 'border-[rgba(23,22,20,0.2)]'
              }`}
            >
              <span className="text-[14px] text-[#171614]">{t('card')}</span>
              <input
                type="radio"
                name="paymentMethod"
                value="card"
                checked={effectivePaymentMethod === 'card'}
                onChange={() => setPaymentMethod('card')}
              />
            </label>
            {effectivePaymentMethod === 'card' && (
              <p className="text-[12px] text-[#5A554C]">{t('cardNote')}</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 border border-[rgba(23,22,20,0.14)] p-6 space-y-4">
          <div className="space-y-3 text-[14px]">
            <div className="flex justify-between">
              <span className="text-[#5A554C]">{t('subtotal')}</span>
              <span className="tabular-nums font-semibold">
                {formatMoney(subtotalEgp, currency, locale)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A554C]">{t('shipping')}</span>
              <span className="tabular-nums">
                {formatMoney(shippingEgp, currency, locale)}
              </span>
            </div>
            {codFeeEgp > 0 && (
              <div className="flex justify-between">
                <span className="text-[#5A554C]">{t('codFee')}</span>
                <span className="tabular-nums">
                  {formatMoney(codFeeEgp, currency, locale)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-[rgba(23,22,20,0.14)] pt-3 text-[17px]">
              <span>{t('total')}</span>
              <span className="font-semibold tabular-nums">
                {formatMoney(totalEgp, currency, locale)}
              </span>
            </div>
          </div>

          <p className="text-[14px] text-[#785A32]">
            {t('promisedDate', {
              date: formatArrivalDate(promisedDate, locale),
            })}
          </p>

          {errorMsg && (
            <p role="alert" className="text-[13px] text-[#8B2E2E]">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-[52px] bg-[#171614] text-[#F6F2EA] text-[15px] maat-transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? t('submitting') : t('submitOrder')}
          </button>
        </div>
      </form>
    </div>
  );
}
