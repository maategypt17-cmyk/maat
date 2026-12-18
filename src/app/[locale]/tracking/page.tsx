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
    <div className="mx-auto max-w-[780px] px-4 sm:px-8 py-14 sm:py-24 space-y-12">
      <div className="border-b border-line pb-8 space-y-3">
        <h1 className="font-display text-[34px] sm:text-[46px] font-normal text-green leading-[1.15]">
          {t('title')}
        </h1>
        <p className="text-[16px] text-muted max-w-[60ch]">{t('subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-end">
        <label className="sm:col-span-6 block space-y-1.5 text-[14px]">
          <span className="text-muted">{t('placeholder')}</span>
          <input
            type="text"
            required
            value={queryNumber}
            onChange={(e) => setQueryNumber(e.target.value)}
            placeholder={t('placeholder')}
            className="maat-input tabular-nums"
          />
        </label>

        <label className="sm:col-span-3 block space-y-1.5 text-[14px]">
          <span className="text-muted">{t('phoneLast4Label')}</span>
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
            className="maat-input tabular-nums"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="maat-btn-primary sm:col-span-3 px-6 text-[14px] disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          {loading ? t('searching') : t('search')}
        </button>
      </form>

      {searched && !record && (
        <p className="text-[16px] text-muted border-t border-line pt-6">
          {t('notFound')}
        </p>
      )}

      {record && (
        <div className="space-y-10 border-t border-line pt-10">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <h2 className="font-display text-[28px] font-normal text-green">
              {t(`status.${record.status}` as never)}
            </h2>
            <span className="text-[14px] text-gold tabular-nums tracking-[0.04em]">
              {record.orderNumber}
            </span>
          </div>

          {delayed && (
            <div
              role="status"
              className="border-t border-b border-gold py-4 text-[15px] text-ink"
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

          <dl className="divide-y divide-line text-[15px]">
            <div className="py-4 flex justify-between gap-4">
              <dt className="text-muted">{t('promisedLabel')}</dt>
              <dd className="text-ink" suppressHydrationWarning>
                {formatArrivalDate(
                  new Date(record.promisedDeliveryDate),
                  locale,
                )}
              </dd>
            </div>
            <div className="py-4 flex justify-between gap-4">
              <dt className="text-muted">{t('destinationLabel')}</dt>
              <dd className="text-ink">
                {tDest(record.destinationCountry)}
              </dd>
            </div>
            {record.carrier && (
              <div className="py-4 flex justify-between gap-4">
                <dt className="text-muted">{t('carrierLabel')}</dt>
                <dd className="text-ink">{record.carrier}</dd>
              </div>
            )}
            {record.trackingNumber && (
              <div className="py-4 flex justify-between gap-4">
                <dt className="text-muted">{t('trackingNumberLabel')}</dt>
                <dd className="text-green tabular-nums">
                  {record.trackingUrl &&
                  /^https?:\/\//i.test(record.trackingUrl) ? (
                    <a
                      href={record.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-gold maat-transition"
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
            <h3 className="text-[13px] text-gold tracking-[0.06em]">{t('eventsTitle')}</h3>
            <div className="divide-y divide-line">
              {record.events.map((evt, index) => (
                <div key={`${evt.at}-${index}`} className="py-4 space-y-1">
                  <div className="flex justify-between gap-4 text-[14px]">
                    <span className="text-green">
                      {t(`status.${evt.to}` as never)}
                    </span>
                    <span className="text-muted tabular-nums">
                      {formatFullDate(evt.at, locale)}
                    </span>
                  </div>
                  <p className="text-[14px] text-muted">{evt.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
