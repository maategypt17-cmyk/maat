'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useStore } from '@/components/StoreProvider';
import { getOrderTrackingByNumberAndPhone } from '@/lib/store-service';
import {
  formatArrivalDate,
  formatFullDate,
  isOrderDelayed,
} from '@/lib/delivery';
import type { OrderTrackingProjection } from '@/types/maat';

export default function TrackingPage() {
  const t = useTranslations('tracking');
  const tDest = useTranslations('destinations');
  const { locale } = useStore();

  const [queryNumber, setQueryNumber] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [record, setRecord] = useState<OrderTrackingProjection | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const runLookup = async (code: string, last4: string) => {
    const clean = code.trim().toUpperCase();
    const cleanLast4 = last4.replace(/\D/g, '').slice(-4);
    if (!clean || !/^\d{4}$/.test(cleanLast4)) return;
    setLoading(true);
    setSearched(false);
    try {
      const res = await getOrderTrackingByNumberAndPhone(clean, cleanLast4);
      setRecord(res);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const orderParam = params.get('order');
      const last4Param = params.get('last4');
      if (orderParam) setQueryNumber(orderParam);
      if (last4Param) setPhoneLast4(last4Param);
      if (orderParam && last4Param && /^\d{4}$/.test(last4Param)) {
        void runLookup(orderParam, last4Param);
      }
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(queryNumber, phoneLast4);
  };

  const delayed = record
    ? isOrderDelayed(record.promisedDeliveryDate, record.status)
    : false;

  return (
    <div className="mx-auto max-w-[760px] px-4 sm:px-8 py-10 sm:py-16 space-y-10">
      <div className="border-b border-[rgba(23,22,20,0.14)] pb-6 space-y-2">
        <h1 className="font-display text-[32px] font-normal text-[#171614]">
          {t('title')}
        </h1>
        <p className="text-[14px] text-[#5A554C]">{t('subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <label className="sm:col-span-6 block space-y-1.5 text-[12px]">
          <span className="text-[#5A554C]">{t('placeholder')}</span>
          <input
            type="text"
            required
            value={queryNumber}
            onChange={(e) => setQueryNumber(e.target.value)}
            placeholder={t('placeholder')}
            className="w-full h-12 px-4 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614] tabular-nums"
          />
        </label>

        <label className="sm:col-span-3 block space-y-1.5 text-[12px]">
          <span className="text-[#5A554C]">{t('phoneLast4Label')}</span>
          <input
            type="text"
            required
            inputMode="numeric"
            pattern="\d{4}"
            maxLength={4}
            value={phoneLast4}
            onChange={(e) =>
              setPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4))
            }
            placeholder={t('phoneLast4Placeholder')}
            className="w-full h-12 px-4 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614] tabular-nums"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="sm:col-span-3 h-12 px-6 bg-[#171614] text-[#F6F2EA] text-[14px] maat-transition hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          {loading ? t('searching') : t('search')}
        </button>
      </form>

      {searched && !record && (
        <p className="text-[15px] text-[#5A554C] border-t border-[rgba(23,22,20,0.14)] pt-6">
          {t('notFound')}
        </p>
      )}

      {record && (
        <div className="space-y-8 border-t border-[rgba(23,22,20,0.14)] pt-8">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <h2 className="font-display text-[24px] font-normal text-[#171614]">
              {t(`status.${record.status}` as never)}
            </h2>
            <span className="text-[13px] text-[#5A554C] tabular-nums">
              {record.orderNumber}
            </span>
          </div>

          {delayed && (
            <div
              role="status"
              className="border border-[#785A32] p-4 text-[14px] text-[#785A32]"
              suppressHydrationWarning
            >
              {t('lateNotice', {
                date: formatArrivalDate(
                  new Date(record.promisedDeliveryDate),
                  locale,
                ),
              })}
            </div>
          )}

          <dl className="divide-y divide-[rgba(23,22,20,0.14)] text-[14px]">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#5A554C]">{t('promisedLabel')}</dt>
              <dd className="text-[#785A32]" suppressHydrationWarning>
                {formatArrivalDate(
                  new Date(record.promisedDeliveryDate),
                  locale,
                )}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#5A554C]">{t('destinationLabel')}</dt>
              <dd className="text-[#171614]">
                {tDest(record.destinationCountry)}
              </dd>
            </div>
            {record.carrier && (
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#5A554C]">{t('carrierLabel')}</dt>
                <dd className="text-[#171614]">{record.carrier}</dd>
              </div>
            )}
            {record.trackingNumber && (
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#5A554C]">{t('trackingNumberLabel')}</dt>
                <dd className="text-[#171614] tabular-nums">
                  {record.trackingUrl &&
                  /^https?:\/\//i.test(record.trackingUrl) ? (
                    <a
                      href={record.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      {record.trackingNumber}
                    </a>
                  ) : (
                    record.trackingNumber
                  )}
                </dd>
              </div>
            )}
          </dl>

          <div className="space-y-4 pt-4">
            <h3 className="text-[14px] text-[#5A554C]">{t('eventsTitle')}</h3>
            <div className="divide-y divide-[rgba(23,22,20,0.14)]">
              {record.events.map((evt, index) => (
                <div key={`${evt.at}-${index}`} className="py-4 space-y-1">
                  <div className="flex justify-between gap-4 text-[13px]">
                    <span className="text-[#171614]">
                      {t(`status.${evt.to}` as never)}
                    </span>
                    <span className="text-[#5A554C] tabular-nums">
                      {formatFullDate(evt.at, locale)}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#5A554C]">{evt.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
