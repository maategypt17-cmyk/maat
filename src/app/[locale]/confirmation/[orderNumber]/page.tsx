'use client';

import { use, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { getOrderTrackingByNumber } from '@/lib/store-service';
import { formatArrivalDate } from '@/lib/delivery';
import type { OrderTrackingProjection } from '@/types/maat';

export default function ConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = use(params);
  const decoded = decodeURIComponent(orderNumber);
  const t = useTranslations('confirmation');
  const tTrack = useTranslations('tracking');
  const { locale } = useStore();

  const [record, setRecord] = useState<OrderTrackingProjection | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getOrderTrackingByNumber(decoded)
      .then((res) => {
        if (active) setRecord(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [decoded]);

  return (
    <div className="mx-auto max-w-[720px] px-4 sm:px-8 py-14 sm:py-20 space-y-8">
      <div className="border-b border-[rgba(23,22,20,0.14)] pb-6 space-y-2">
        <h1 className="text-[28px] font-normal text-[#171614]">{t('title')}</h1>
        <p className="text-[15px] text-[#785A32] tabular-nums">{decoded}</p>
      </div>

      {loading ? (
        <div className="h-32 bg-[#EFEAE0]" />
      ) : !record ? (
        <p className="text-[15px] text-[#5A554C]">{t('notFound')}</p>
      ) : (
        <dl className="divide-y divide-[rgba(23,22,20,0.14)] text-[14px]">
          <div className="py-4 flex justify-between gap-4">
            <dt className="text-[#5A554C]">{t('orderNumberLabel')}</dt>
            <dd className="tabular-nums font-semibold text-[#171614]">
              {record.orderNumber}
            </dd>
          </div>
          <div className="py-4 flex justify-between gap-4">
            <dt className="text-[#5A554C]">{t('promisedDateLabel')}</dt>
            <dd className="text-[#785A32]">
              {formatArrivalDate(new Date(record.promisedDeliveryDate), locale)}
            </dd>
          </div>
          <div className="py-4 flex justify-between gap-4">
            <dt className="text-[#5A554C]">{t('paymentStatusLabel')}</dt>
            <dd className="text-[#171614]">
              {tTrack(`payment.${record.paymentStatus}` as never)}
            </dd>
          </div>
        </dl>
      )}

      <div className="flex flex-col sm:flex-row gap-4 pt-4">
        <Link
          href={`/tracking?order=${encodeURIComponent(decoded)}`}
          className="h-[52px] px-8 bg-[#171614] text-[#F6F2EA] text-[14px] flex items-center justify-center maat-transition hover:opacity-90"
        >
          {t('trackOrder')}
        </Link>
        <Link
          href="/"
          className="h-[52px] px-8 border border-[rgba(23,22,20,0.22)] text-[#171614] text-[14px] flex items-center justify-center maat-transition hover:border-[#171614]"
        >
          {t('continueShopping')}
        </Link>
      </div>
    </div>
  );
}
