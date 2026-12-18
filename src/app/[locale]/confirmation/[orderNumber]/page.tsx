'use client';

import { use, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import {
  getOrderTrackingByNumberAndPhone,
  type PlaceOrderResult,
} from '@/lib/store-service';
import { formatMoney } from '@/lib/currency';
import { formatArrivalDate } from '@/lib/delivery';

export default function ConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = use(params);
  const decoded = decodeURIComponent(orderNumber);
  const t = useTranslations('confirmation');
  const tTrack = useTranslations('tracking');
  const { locale, currency, rates, settings } = useStore();

  const [summary, setSummary] = useState<{
    orderNumber: string;
    phoneLast4: string;
    promisedDeliveryDate: string;
    paymentStatus: string;
    totalEgp?: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const urlParams =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : null;
    const last4Param = urlParams?.get('last4') ?? '';

    try {
      const cached = sessionStorage.getItem(`maat_last_order_${decoded}`);
      if (cached) {
        const parsed = JSON.parse(cached) as PlaceOrderResult;
        if (active) {
          setSummary({
            orderNumber: parsed.orderNumber,
            phoneLast4: parsed.phoneLast4,
            promisedDeliveryDate: parsed.promisedDeliveryDate,
            paymentStatus: parsed.paymentStatus,
            totalEgp: parsed.totalEgp,
          });
          setLoading(false);
          return;
        }
      }
    } catch {
      // Ignore storage error
    }

    if (last4Param && /^\d{4}$/.test(last4Param)) {
      getOrderTrackingByNumberAndPhone(decoded, last4Param)
        .then((res) => {
          if (active && res) {
            setSummary({
              orderNumber: res.orderNumber,
              phoneLast4: last4Param,
              promisedDeliveryDate: res.promisedDeliveryDate,
              paymentStatus: res.paymentStatus,
            });
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [decoded]);

  const trackingHref = summary?.phoneLast4
    ? `/tracking?order=${encodeURIComponent(decoded)}&last4=${encodeURIComponent(
        summary.phoneLast4,
      )}`
    : `/tracking?order=${encodeURIComponent(decoded)}`;

  const whatsappMessage = summary
    ? t('whatsappOrderMessage', {
        orderNumber: summary.orderNumber,
        total:
          typeof summary.totalEgp === 'number'
            ? formatMoney(summary.totalEgp, currency, locale, rates)
            : summary.orderNumber,
        date: formatArrivalDate(new Date(summary.promisedDeliveryDate), locale),
      })
    : decoded;
  const whatsappDigits = settings.whatsappNumber.replace(/\D/g, '');
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(whatsappMessage)}`
    : `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <div className="mx-auto max-w-[720px] px-4 sm:px-8 py-14 sm:py-20 space-y-8">
      <div className="border-b border-[rgba(23,22,20,0.14)] pb-6 space-y-2">
        <h1 className="font-display text-[32px] font-normal text-[#171614]">
          {t('title')}
        </h1>
        <p className="text-[15px] text-[#785A32] tabular-nums">{decoded}</p>
      </div>

      {loading ? (
        <div className="h-32 bg-[#EFEAE0]" />
      ) : !summary ? (
        <p className="text-[15px] text-[#5A554C]">{t('notFound')}</p>
      ) : (
        <dl className="divide-y divide-[rgba(23,22,20,0.14)] text-[14px]">
          <div className="py-4 flex justify-between gap-4">
            <dt className="text-[#5A554C]">{t('orderNumberLabel')}</dt>
            <dd className="tabular-nums font-semibold text-[#171614]">
              {summary.orderNumber}
            </dd>
          </div>
          {typeof summary.totalEgp === 'number' && (
            <div className="py-4 flex justify-between gap-4">
              <dt className="text-[#5A554C]">{t('amountLabel')}</dt>
              <dd className="tabular-nums font-semibold text-[#171614]" suppressHydrationWarning>
                {formatMoney(summary.totalEgp, currency, locale, rates)}
              </dd>
            </div>
          )}
          <div className="py-4 flex justify-between gap-4">
            <dt className="text-[#5A554C]">{t('promisedDateLabel')}</dt>
            <dd className="text-[#785A32]" suppressHydrationWarning>
              {formatArrivalDate(new Date(summary.promisedDeliveryDate), locale)}
            </dd>
          </div>
          <div className="py-4 flex justify-between gap-4">
            <dt className="text-[#5A554C]">{t('paymentStatusLabel')}</dt>
            <dd className="text-[#171614]">
              {tTrack(`payment.${summary.paymentStatus}` as never)}
            </dd>
          </div>
        </dl>
      )}

      <div className="flex flex-col sm:flex-row flex-wrap gap-4 pt-4">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="h-[52px] px-7 bg-[#171614] text-[#F6F2EA] text-[14px] flex items-center justify-center maat-transition hover:opacity-90"
        >
          {t('whatsappConfirmCta')}
        </a>
        <Link
          href={trackingHref}
          className="h-[52px] px-7 border border-[#171614] text-[#171614] text-[14px] flex items-center justify-center maat-transition hover:bg-[#EFEAE0]"
        >
          {t('trackOrder')}
        </Link>
        <Link
          href="/"
          className="h-[52px] px-7 border border-[rgba(23,22,20,0.22)] text-[#171614] text-[14px] flex items-center justify-center maat-transition hover:border-[#171614]"
        >
          {t('continueShopping')}
        </Link>
      </div>
    </div>
  );
}
