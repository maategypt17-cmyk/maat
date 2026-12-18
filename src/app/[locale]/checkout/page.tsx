'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { createOrderAtomic } from '@/lib/store-service';
import { convertFromEgp, formatMoney, formatNumber } from '@/lib/currency';
import {
  SHORTEST_MARKETS_FIRST,
  calculateCodFeeEgp,
  calculateEffectiveShippingEgp,
  calculatePromisedDeliveryDate,
  formatArrivalDate,
  isCodEligible,
  isValidPhoneForDestination,
} from '@/lib/delivery';
import { auth } from '@/lib/firebase';
import type { DestinationCountry } from '@/types/maat';

export default function CheckoutPage() {
  const t = useTranslations('checkout');
  const tDest = useTranslations('destinations');
  const router = useRouter();
  const {
    locale,
    currency,
    rates,
    paymobConnected,
    destination,
    setDestination,
    shippingMethod,
    setShippingMethod,
    settings,
    cart,
    updateCartQty,
    removeFromCart,
    clearCart,
  } = useStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [governorate, setGovernorate] = useState(
    locale === 'ar' ? 'القاهرة' : 'Cairo',
  );
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<
    'cod' | 'card' | 'instapay' | 'wallet'
  >('cod');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [phoneError, setPhoneError] = useState('');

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
  const hasInstaPay = Boolean(settings.instaPayHandle.trim());
  const hasWallet = Boolean(settings.walletNumber.trim());

  const effectivePaymentMethod: 'cod' | 'card' | 'instapay' | 'wallet' = (() => {
    if (paymentMethod === 'cod' && codAllowed) return 'cod';
    if (paymentMethod === 'instapay' && hasInstaPay) return 'instapay';
    if (paymentMethod === 'wallet' && hasWallet) return 'wallet';
    if (paymentMethod === 'card' && paymobConnected) return 'card';
    if (codAllowed) return 'cod';
    if (hasInstaPay) return 'instapay';
    if (hasWallet) return 'wallet';
    if (paymobConnected) return 'card';
    return 'cod';
  })();

  const canPlaceOrder =
    cart.length > 0 &&
    (codAllowed || hasInstaPay || hasWallet || paymobConnected);

  const subtotalEgp = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.qty,
    0,
  );
  const threshold = settings.freeShippingThresholdEgp;
  const standardCostEgp = calculateEffectiveShippingEgp(
    destination,
    'standard',
    subtotalEgp,
    threshold,
  );
  const expressCostEgp = calculateEffectiveShippingEgp(
    destination,
    'express',
    subtotalEgp,
    threshold,
  );
  const shippingEgp = calculateEffectiveShippingEgp(
    destination,
    shippingMethod,
    subtotalEgp,
    threshold,
  );
  const codFeeEgp = calculateCodFeeEgp(
    destination,
    effectivePaymentMethod,
    settings.codFeeEgp,
  );
  const totalEgp = subtotalEgp + shippingEgp + codFeeEgp;

  const minDaysMax = cart.length > 0 ? Math.max(...cart.map((i) => i.deliveryMinDays)) : 3;
  const maxDaysMax = cart.length > 0 ? Math.max(...cart.map((i) => i.deliveryMaxDays)) : 5;

  const standardDate = calculatePromisedDeliveryDate(
    minDaysMax,
    maxDaysMax,
    destination,
    new Date(),
    'standard',
  );
  const expressDate = calculatePromisedDeliveryDate(
    minDaysMax,
    maxDaysMax,
    destination,
    new Date(),
    'express',
  );
  const promisedDate = shippingMethod === 'express' ? expressDate : standardDate;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !canPlaceOrder) return;
    setErrorMsg('');
    setPhoneError('');

    if (!isValidPhoneForDestination(phone, destination)) {
      setPhoneError(t('phoneInvalid'));
      return;
    }

    if (!termsAccepted) {
      setErrorMsg(t('termsRequired'));
      return;
    }

    setSubmitting(true);
    try {
      const result = await createOrderAtomic({
        idempotencyKey: idempotencyKeyRef.current,
        locale,
        displayCurrency: currency,
        displayTotal: convertFromEgp(totalEgp, currency, rates),
        destinationCountry: destination,
        shippingMethod,
        freeShippingThresholdEgp: threshold,
        codFeeOverride: settings.codFeeEgp,
        items: cart,
        customer: {
          name,
          email: email.trim(),
          phone,
          address,
          city: city || governorate,
          governorate,
          deliveryNotes: deliveryNotes.trim() || undefined,
        },
        paymentMethod: effectivePaymentMethod,
        customerId: auth.currentUser?.uid,
      });

      try {
        sessionStorage.setItem(
          `maat_last_order_${result.orderNumber}`,
          JSON.stringify(result),
        );
      } catch {
        // Ignore sessionStorage failures
      }

      clearCart();
      router.push(
        `/order/${encodeURIComponent(result.orderNumber)}?last4=${encodeURIComponent(
          result.phoneLast4,
        )}`,
      );
    } catch (err) {
      console.error(err);
      setErrorMsg(t('errorGeneric'));
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-[720px] px-4 sm:px-8 py-20 space-y-6">
        <h1 className="font-display text-[32px] font-normal">{t('title')}</h1>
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
    <div className="mx-auto max-w-[1020px] px-4 sm:px-8 py-10 sm:py-14">
      <div className="border-b border-[rgba(23,22,20,0.14)] pb-6 mb-10 space-y-2">
        <h1 className="font-display text-[32px] font-normal text-[#171614]">
          {t('title')}
        </h1>
        <p className="text-[14px] text-[#5A554C]">{t('subtitle')}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start"
      >
        <div className="lg:col-span-7 space-y-5">
          {/* In-flow Bag Review */}
          <div className="border border-[rgba(23,22,20,0.14)] p-4 space-y-3">
            <p className="text-[13px] text-[#5A554C]">{t('bagItemsTitle')}</p>
            <div className="divide-y divide-[rgba(23,22,20,0.1)]">
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId}`}
                  className="py-3 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div>
                    <p className="text-[#171614]">{item.title[locale]}</p>
                    <p className="text-[12px] text-[#5A554C]">
                      {item.variantLabel[locale]} ·{' '}
                      {formatMoney(item.unitPrice, currency, locale, rates)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-9 border border-[rgba(23,22,20,0.2)] inline-flex items-center gap-2 px-2">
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
                        className="w-6 cursor-pointer"
                      >
                        −
                      </button>
                      <span className="tabular-nums">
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
                        className="w-6 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        removeFromCart(item.productId, item.variantId)
                      }
                      className="text-[12px] text-[#5A554C] underline cursor-pointer"
                    >
                      {t('remove')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <span className="text-[#5A554C]">{t('emailOptional')}</span>
              <input
                type="email"
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('phone')}</span>
            <input
              type="tel"
              required
              minLength={6}
              maxLength={40}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (phoneError) setPhoneError('');
              }}
              className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
            />
            {phoneError && (
              <span role="alert" className="block text-[12px] text-[#8B2E2E]">
                {phoneError}
              </span>
            )}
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1.5 text-[13px]">
              <span className="text-[#5A554C]">{t('governorate')}</span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={governorate}
                placeholder={t('governoratePlaceholder')}
                onChange={(e) => setGovernorate(e.target.value)}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
              />
            </label>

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
                  setPhoneError('');
                }}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[14px] text-[#171614]"
              >
                {SHORTEST_MARKETS_FIRST.map((d) => (
                  <option key={d} value={d}>
                    {tDest(d)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('deliveryNotes')}</span>
            <textarea
              rows={2}
              maxLength={400}
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              className="w-full p-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[14px] text-[#171614]"
            />
          </label>

          {/* Shipping Method Selection with Arrival Dates */}
          <div className="pt-4 space-y-3 border-t border-[rgba(23,22,20,0.14)]">
            <span className="block text-[14px] text-[#171614]">
              {t('shippingMethod')}
            </span>
            <label
              className={`flex items-center justify-between p-4 border cursor-pointer ${
                shippingMethod === 'standard'
                  ? 'border-[#171614]'
                  : 'border-[rgba(23,22,20,0.2)]'
              }`}
            >
              <span className="text-[14px] text-[#171614]" suppressHydrationWarning>
                {t('standardShipping', {
                  amount:
                    standardCostEgp === 0
                      ? t('freeLabel')
                      : formatMoney(standardCostEgp, currency, locale, rates),
                  date: formatArrivalDate(standardDate, locale),
                })}
              </span>
              <input
                type="radio"
                name="shippingMethod"
                value="standard"
                checked={shippingMethod === 'standard'}
                onChange={() => setShippingMethod('standard')}
              />
            </label>
            <label
              className={`flex items-center justify-between p-4 border cursor-pointer ${
                shippingMethod === 'express'
                  ? 'border-[#171614]'
                  : 'border-[rgba(23,22,20,0.2)]'
              }`}
            >
              <span className="text-[14px] text-[#171614]" suppressHydrationWarning>
                {t('expressShipping', {
                  amount: formatMoney(expressCostEgp, currency, locale, rates),
                  date: formatArrivalDate(expressDate, locale),
                })}
              </span>
              <input
                type="radio"
                name="shippingMethod"
                value="express"
                checked={shippingMethod === 'express'}
                onChange={() => setShippingMethod('express')}
              />
            </label>
          </div>

          {/* Payment Methods */}
          <div className="pt-4 space-y-3 border-t border-[rgba(23,22,20,0.14)]">
            <span className="block text-[14px] text-[#171614]">
              {t('paymentMethod')}
            </span>

            <div className="space-y-2">
              <label
                className={`flex items-center justify-between p-4 border cursor-pointer ${
                  effectivePaymentMethod === 'cod' && codAllowed
                    ? 'border-[#171614]'
                    : 'border-[rgba(23,22,20,0.2)]'
                } ${!codAllowed ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span className="text-[14px] text-[#171614]">
                  {t('cod', {
                    fee: formatMoney(settings.codFeeEgp, currency, locale, rates),
                  })}
                </span>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  disabled={!codAllowed}
                  checked={effectivePaymentMethod === 'cod' && codAllowed}
                  onChange={() => setPaymentMethod('cod')}
                />
              </label>
              {effectivePaymentMethod === 'cod' && codAllowed && (
                <p className="text-[12px] text-[#785A32] px-1">
                  {t('codConfirmLabel', {
                    amount: formatMoney(totalEgp, currency, locale, rates),
                  })}
                </p>
              )}
            </div>

            {hasInstaPay && (
              <div className="space-y-2">
                <label
                  className={`flex items-center justify-between p-4 border cursor-pointer ${
                    effectivePaymentMethod === 'instapay'
                      ? 'border-[#171614]'
                      : 'border-[rgba(23,22,20,0.2)]'
                  }`}
                >
                  <span className="text-[14px] text-[#171614]">
                    {t('instapay', { handle: settings.instaPayHandle })}
                  </span>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="instapay"
                    checked={effectivePaymentMethod === 'instapay'}
                    onChange={() => setPaymentMethod('instapay')}
                  />
                </label>
                {effectivePaymentMethod === 'instapay' && (
                  <p className="text-[12px] text-[#785A32] px-1">
                    {t('instapayNote', { handle: settings.instaPayHandle })}
                  </p>
                )}
              </div>
            )}

            {hasWallet && (
              <div className="space-y-2">
                <label
                  className={`flex items-center justify-between p-4 border cursor-pointer ${
                    effectivePaymentMethod === 'wallet'
                      ? 'border-[#171614]'
                      : 'border-[rgba(23,22,20,0.2)]'
                  }`}
                >
                  <span className="text-[14px] text-[#171614]">
                    {t('wallet', { number: settings.walletNumber })}
                  </span>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="wallet"
                    checked={effectivePaymentMethod === 'wallet'}
                    onChange={() => setPaymentMethod('wallet')}
                  />
                </label>
                {effectivePaymentMethod === 'wallet' && (
                  <p className="text-[12px] text-[#785A32] px-1">
                    {t('walletNote', { number: settings.walletNumber })}
                  </p>
                )}
              </div>
            )}

            {paymobConnected && (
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
            )}

            {!codAllowed && !paymobConnected && !hasInstaPay && !hasWallet && (
              <p className="text-[13px] text-[#8B2E2E]">{t('codOnlyEgypt')}</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 border border-[rgba(23,22,20,0.14)] p-6 space-y-4">
          <div className="space-y-3 text-[14px]">
            <div className="flex justify-between">
              <span className="text-[#5A554C]">{t('subtotal')}</span>
              <span className="tabular-nums font-semibold">
                {formatMoney(subtotalEgp, currency, locale, rates)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A554C]">{t('shipping')}</span>
              <span className="tabular-nums">
                {shippingEgp === 0
                  ? t('freeLabel')
                  : formatMoney(shippingEgp, currency, locale, rates)}
              </span>
            </div>
            {codFeeEgp > 0 && (
              <div className="flex justify-between">
                <span className="text-[#5A554C]">{t('codFee')}</span>
                <span className="tabular-nums">
                  {formatMoney(codFeeEgp, currency, locale, rates)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-[rgba(23,22,20,0.14)] pt-3 text-[17px]">
              <span>{t('total')}</span>
              <span className="font-semibold tabular-nums">
                {formatMoney(totalEgp, currency, locale, rates)}
              </span>
            </div>
          </div>

          <p className="text-[14px] text-[#785A32]" suppressHydrationWarning>
            {t('promisedDate', {
              date: formatArrivalDate(promisedDate, locale),
            })}
          </p>

          <label className="flex items-start gap-2.5 text-[13px] text-[#5A554C] cursor-pointer pt-2">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => {
                setTermsAccepted(e.target.checked);
                if (e.target.checked && errorMsg === t('termsRequired')) {
                  setErrorMsg('');
                }
              }}
              className="mt-1"
            />
            <span>
              {t('termsLabel')}{' '}
              <Link
                href="/policies"
                className="text-[#171614] underline hover:text-[#785A32]"
              >
                {t('termsLink')}
              </Link>
            </span>
          </label>

          {errorMsg && (
            <p role="alert" className="text-[13px] text-[#8B2E2E]">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !canPlaceOrder}
            className="w-full h-[52px] bg-[#171614] text-[#F6F2EA] text-[15px] maat-transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? t('submitting') : t('submitOrder')}
          </button>
        </div>
      </form>
    </div>
  );
}
