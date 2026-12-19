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
  const [transferRef, setTransferRef] = useState('');
  const [transferReceipt, setTransferReceipt] = useState('');
  const [receiptError, setReceiptError] = useState('');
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

  const subtotalEgp = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.qty,
    0,
  );
  const codMaxOrderEgp = settings.codMaxOrderEgp ?? 15000;
  const codOverLimit = codMaxOrderEgp > 0 && subtotalEgp > codMaxOrderEgp;
  const codAllowed = isCodEligible(destination) && !codOverLimit;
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

  const threshold = settings.freeShippingThresholdEgp;
  const standardCostEgp = calculateEffectiveShippingEgp(
    destination,
    'standard',
    subtotalEgp,
    threshold,
    settings.shippingRatesEgp,
    settings.expressSurchargeEgp,
  );
  const expressCostEgp = calculateEffectiveShippingEgp(
    destination,
    'express',
    subtotalEgp,
    threshold,
    settings.shippingRatesEgp,
    settings.expressSurchargeEgp,
  );
  const shippingEgp = calculateEffectiveShippingEgp(
    destination,
    shippingMethod,
    subtotalEgp,
    threshold,
    settings.shippingRatesEgp,
    settings.expressSurchargeEgp,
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

  const handleReceiptChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setReceiptError('');
    const file = e.target.files?.[0];
    if (!file) {
      setTransferReceipt('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 600;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.65);
        if (dataUrl.length > 72000) {
          const smaller = canvas.toDataURL('image/jpeg', 0.42);
          if (smaller.length > 72000) {
            setReceiptError(t('transferReceiptTooLarge'));
            return;
          }
          setTransferReceipt(smaller);
          return;
        }
        setTransferReceipt(dataUrl);
      };
      img.src = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  };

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
        transferReceipt:
          effectivePaymentMethod === 'instapay' ||
          effectivePaymentMethod === 'wallet'
            ? transferReceipt || undefined
            : undefined,
        transferRef:
          effectivePaymentMethod === 'instapay' ||
          effectivePaymentMethod === 'wallet'
            ? transferRef.trim() || undefined
            : undefined,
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
      <div className="mx-auto max-w-[720px] px-4 sm:px-8 py-24 space-y-6">
        <h1 className="font-display text-[32px] sm:text-[40px] font-normal text-green leading-[1.15]">
          {t('title')}
        </h1>
        <p className="text-[16px] text-muted">{t('emptyBag')}</p>
        <Link
          href="/collection"
          className="maat-btn-primary inline-flex px-8 text-[14px] items-center"
        >
          {locale === 'ar' ? 'تصفح المجموعة' : 'Browse collection'}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1160px] px-4 sm:px-8 py-12 sm:py-20">
      <div className="border-b border-line pb-6 mb-12 space-y-2">
        <h1 className="font-display text-[34px] sm:text-[44px] font-normal text-green leading-[1.15]">
          {t('title')}
        </h1>
        <p className="text-[15px] text-muted max-w-[60ch]">{t('subtitle')}</p>
        <p className="text-[13px] text-gold tabular-nums">
          {t('cutoffPromiseNote', {
            hour: formatNumber(settings.orderCutoffHourCairo ?? 15, locale),
          })}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-14 items-start"
      >
        <div className="lg:col-span-7 space-y-8">
          {/* In-flow Bag Review */}
          <div className="border-t border-b border-line py-5 space-y-3">
            <p className="text-[13px] text-gold">{t('bagItemsTitle')}</p>
            <div className="divide-y divide-line">
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId}`}
                  className="py-3.5 flex items-center justify-between gap-4 text-[14px]"
                >
                  <div>
                    <p className="text-green">{item.title[locale]}</p>
                    <p className="text-[13px] text-muted tabular-nums">
                      {item.variantLabel[locale]} ·{' '}
                      {formatMoney(item.unitPrice, currency, locale, rates)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="h-9 border border-line inline-flex items-center gap-2.5 px-2.5">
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
                        className="w-6 text-green hover:text-gold maat-transition cursor-pointer"
                      >
                        −
                      </button>
                      <span className="tabular-nums text-ink">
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
                        className="w-6 text-green hover:text-gold maat-transition cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        removeFromCart(item.productId, item.variantId)
                      }
                      className="text-[13px] text-muted hover:text-gold underline maat-transition cursor-pointer"
                    >
                      {t('remove')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('name')}</span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="maat-input"
              />
            </label>

            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('emailOptional')}</span>
              <input
                type="email"
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="maat-input"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-[14px]">
            <span className="text-muted">{t('phone')}</span>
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
              className="maat-input"
            />
            {phoneError && (
              <span role="alert" className="block text-[13px] text-ink border-s-2 border-gold ps-3 mt-1.5">
                {phoneError}
              </span>
            )}
          </label>

          <label className="block space-y-1.5 text-[14px]">
            <span className="text-muted">{t('address')}</span>
            <input
              type="text"
              required
              minLength={4}
              maxLength={400}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="maat-input"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('governorate')}</span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={governorate}
                placeholder={t('governoratePlaceholder')}
                onChange={(e) => setGovernorate(e.target.value)}
                className="maat-input"
              />
            </label>

            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('city')}</span>
              <input
                type="text"
                required
                maxLength={100}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="maat-input"
              />
            </label>

            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('destination')}</span>
              <select
                value={destination}
                onChange={(e) => {
                  const next = e.target.value as DestinationCountry;
                  setDestination(next);
                  setGovernorate(tDest(next));
                  setPhoneError('');
                }}
                className="maat-input bg-ivory text-ink"
              >
                {SHORTEST_MARKETS_FIRST.map((d) => (
                  <option key={d} value={d}>
                    {tDest(d)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5 text-[14px]">
            <span className="text-muted">{t('deliveryNotes')}</span>
            <textarea
              rows={2}
              maxLength={400}
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              className="maat-input h-auto py-3"
            />
          </label>

          {/* Shipping Method Selection with Arrival Dates */}
          <div className="pt-6 space-y-3 border-t border-line">
            <span className="block text-[15px] text-green">
              {t('shippingMethod')}
            </span>
            <label
              className={`flex items-center justify-between p-4 border cursor-pointer maat-transition ${
                shippingMethod === 'standard'
                  ? 'border-gold bg-line/20'
                  : 'border-line hover:border-green/50'
              }`}
            >
              <span className="text-[14px] text-ink" suppressHydrationWarning>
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
                className="accent-green"
              />
            </label>
            <label
              className={`flex items-center justify-between p-4 border cursor-pointer maat-transition ${
                shippingMethod === 'express'
                  ? 'border-gold bg-line/20'
                  : 'border-line hover:border-green/50'
              }`}
            >
              <span className="text-[14px] text-ink" suppressHydrationWarning>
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
                className="accent-green"
              />
            </label>
          </div>

          {/* Payment Methods */}
          <div className="pt-6 space-y-3 border-t border-line">
            <span className="block text-[15px] text-green">
              {t('paymentMethod')}
            </span>

            <div className="space-y-2">
              <label
                className={`flex items-center justify-between p-4 border cursor-pointer maat-transition ${
                  effectivePaymentMethod === 'cod' && codAllowed
                    ? 'border-gold bg-line/20'
                    : 'border-line hover:border-green/50'
                } ${!codAllowed ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span className="text-[14px] text-ink">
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
                  className="accent-green"
                />
              </label>
              {codOverLimit && isCodEligible(destination) && (
                <p role="alert" className="text-[13px] text-ink border-s-2 border-gold ps-3">
                  {t('codOverLimitNote', {
                    max: formatMoney(codMaxOrderEgp, currency, locale, rates),
                  })}
                </p>
              )}
              {effectivePaymentMethod === 'cod' && codAllowed && (
                <p className="text-[13px] text-gold px-1">
                  {t('codConfirmLabel', {
                    amount: formatMoney(totalEgp, currency, locale, rates),
                  })}{' '}
                  ·{' '}
                  <Link href="/policies" className="underline hover:text-green">
                    {t('codRulesLink')}
                  </Link>
                </p>
              )}
            </div>

            {hasInstaPay && (
              <div className="space-y-2">
                <label
                  className={`flex items-center justify-between p-4 border cursor-pointer maat-transition ${
                    effectivePaymentMethod === 'instapay'
                      ? 'border-gold bg-line/20'
                      : 'border-line hover:border-green/50'
                  }`}
                >
                  <span className="text-[14px] text-ink">
                    {t('instapay', { handle: settings.instaPayHandle })}
                  </span>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="instapay"
                    checked={effectivePaymentMethod === 'instapay'}
                    onChange={() => setPaymentMethod('instapay')}
                    className="accent-green"
                  />
                </label>
                {effectivePaymentMethod === 'instapay' && (
                  <p className="text-[13px] text-gold px-1">
                    {t('instapayNote', { handle: settings.instaPayHandle })}
                  </p>
                )}
              </div>
            )}

            {hasWallet && (
              <div className="space-y-2">
                <label
                  className={`flex items-center justify-between p-4 border cursor-pointer maat-transition ${
                    effectivePaymentMethod === 'wallet'
                      ? 'border-gold bg-line/20'
                      : 'border-line hover:border-green/50'
                  }`}
                >
                  <span className="text-[14px] text-ink">
                    {t('wallet', { number: settings.walletNumber })}
                  </span>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="wallet"
                    checked={effectivePaymentMethod === 'wallet'}
                    onChange={() => setPaymentMethod('wallet')}
                    className="accent-green"
                  />
                </label>
                {effectivePaymentMethod === 'wallet' && (
                  <p className="text-[13px] text-gold px-1">
                    {t('walletNote', { number: settings.walletNumber })}
                  </p>
                )}
              </div>
            )}

            {(effectivePaymentMethod === 'instapay' ||
              effectivePaymentMethod === 'wallet') && (
              <div className="border-t border-b border-gold/60 py-4 space-y-4 text-[14px]">
                <label className="block space-y-1.5">
                  <span className="text-muted">{t('transferRefLabel')}</span>
                  <input
                    type="text"
                    maxLength={120}
                    value={transferRef}
                    onChange={(e) => setTransferRef(e.target.value)}
                    placeholder={t('transferRefPlaceholder')}
                    className="maat-input"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-muted">{t('transferReceiptLabel')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleReceiptChange}
                    className="w-full py-2 text-[13px] file:me-3 file:border file:border-green file:bg-transparent file:px-3 file:py-1 file:text-green file:cursor-pointer"
                  />
                  <span className="block text-[12px] text-muted">
                    {t('transferReceiptHint')}
                  </span>
                </label>
                {receiptError && (
                  <p role="alert" className="text-[13px] text-ink border-s-2 border-gold ps-3">
                    {receiptError}
                  </p>
                )}
                {transferReceipt && (
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={transferReceipt}
                      alt={t('transferReceiptLabel')}
                      className="w-20 h-24 object-cover border border-line"
                    />
                    <button
                      type="button"
                      onClick={() => setTransferReceipt('')}
                      className="text-[12px] text-muted underline cursor-pointer"
                    >
                      {t('transferReceiptRemove')}
                    </button>
                  </div>
                )}
              </div>
            )}

            {paymobConnected && (
              <label
                className={`flex items-center justify-between p-4 border cursor-pointer maat-transition ${
                  effectivePaymentMethod === 'card'
                    ? 'border-gold bg-line/20'
                    : 'border-line hover:border-green/50'
                }`}
              >
                <span className="text-[14px] text-ink">{t('card')}</span>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="card"
                  checked={effectivePaymentMethod === 'card'}
                  onChange={() => setPaymentMethod('card')}
                  className="accent-green"
                />
              </label>
            )}

            {!codAllowed && !paymobConnected && !hasInstaPay && !hasWallet && (
              <p role="alert" className="text-[13px] text-ink border-s-2 border-gold ps-3">
                {t('codOnlyEgypt')}
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 border-t border-gold pt-8 lg:pt-0 lg:border-t-0 lg:border-s lg:border-line lg:ps-10 space-y-5">
          <div className="space-y-3 text-[15px]">
            <div className="flex justify-between gap-4">
              <span className="text-muted">{t('subtotal')}</span>
              <span className="tabular-nums text-green whitespace-nowrap">
                {formatMoney(subtotalEgp, currency, locale, rates)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted">{t('shipping')}</span>
              <span className="tabular-nums text-ink whitespace-nowrap">
                {shippingEgp === 0
                  ? t('freeLabel')
                  : formatMoney(shippingEgp, currency, locale, rates)}
              </span>
            </div>
            {codFeeEgp > 0 && (
              <div className="flex justify-between gap-4">
                <span className="text-muted">{t('codFee')}</span>
                <span className="tabular-nums text-ink whitespace-nowrap">
                  {formatMoney(codFeeEgp, currency, locale, rates)}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-4 border-t border-line pt-4 text-[18px]">
              <span className="text-green">{t('total')}</span>
              <span className="text-green tabular-nums whitespace-nowrap">
                {formatMoney(totalEgp, currency, locale, rates)}
              </span>
            </div>
          </div>

          <p className="text-[14px] text-gold" suppressHydrationWarning>
            {t('promisedDate', {
              date: formatArrivalDate(promisedDate, locale),
            })}
          </p>

          <label className="flex items-start gap-2.5 text-[14px] text-muted cursor-pointer pt-2">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => {
                setTermsAccepted(e.target.checked);
                if (e.target.checked && errorMsg === t('termsRequired')) {
                  setErrorMsg('');
                }
              }}
              className="mt-1 accent-green"
            />
            <span>
              {t('termsLabel')}{' '}
              <Link
                href="/policies"
                className="text-green underline hover:text-gold maat-transition"
              >
                {t('termsLink')}
              </Link>
            </span>
          </label>

          {errorMsg && (
            <p role="alert" className="text-[13px] text-ink border-s-2 border-gold ps-3">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !canPlaceOrder}
            className="maat-btn-primary w-full text-[15px] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? t('submitting') : t('submitOrder')}
          </button>
        </div>
      </form>
    </div>
  );
}
