'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useStore } from '@/components/StoreProvider';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import { submitDemandRequest } from '@/lib/store-service';

export default function ReturnsPage() {
  const t = useTranslations('returns');
  const { locale, settings } = useStore();
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await submitDemandRequest({
        title: `Return Request: ${orderNumber.trim()}`,
        category: 'Return',
        notes: reason.trim(),
        destinationCountry: 'EG_CAIRO',
        budgetEgp: 0,
        contact: phone.trim(),
        locale,
      });
      setSubmittedOrder(orderNumber.trim());
      setOrderNumber('');
      setPhone('');
      setReason('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[760px] px-4 sm:px-8 py-10 sm:py-16 space-y-10">
      <div className="border-b border-[rgba(23,22,20,0.14)] pb-6 space-y-2">
        <h1 className="font-display text-[32px] font-normal text-[#171614]">
          {t('title')}
        </h1>
        <p className="text-[15px] leading-[1.7] text-[#5A554C]">{t('lead')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 border-b border-[rgba(23,22,20,0.14)] pb-8">
        <div className="space-y-2">
          <h2 className="text-[16px] font-normal text-[#171614]">
            {t('rule1Title')}
          </h2>
          <p className="text-[14px] leading-[1.7] text-[#5A554C]">
            {t('rule1Body')}
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="text-[16px] font-normal text-[#171614]">
            {t('rule2Title')}
          </h2>
          <p className="text-[14px] leading-[1.7] text-[#5A554C]">
            {t('rule2Body')}
          </p>
        </div>
      </div>

      {(settings.supportEmail || settings.phone || settings.whatsappNumber) && (
        <div className="text-[14px] space-y-2">
          <p className="text-[#5A554C]">{t('contactLabel')}</p>
          {settings.supportEmail && (
            <p>
              <a
                href={`mailto:${settings.supportEmail}`}
                className="text-[#171614] underline"
              >
                {settings.supportEmail}
              </a>
            </p>
          )}
          {settings.phone && (
            <p dir="ltr" className="text-start text-[#171614] tabular-nums">
              {settings.phone}
            </p>
          )}
          <WhatsAppButton />
        </div>
      )}

      <div className="border-t border-[rgba(23,22,20,0.14)] pt-8 space-y-6">
        <h2 className="text-[20px] font-normal text-[#171614]">
          {t('formTitle')}
        </h2>

        {submittedOrder ? (
          <p className="text-[15px] text-[#785A32]">
            {t('submitted', { orderNumber: submittedOrder })}
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5 text-[13px]">
              <span className="text-[#5A554C]">{t('orderNumber')}</span>
              <input
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px]"
              />
            </label>
            <label className="block space-y-1.5 text-[13px]">
              <span className="text-[#5A554C]">{t('phone')}</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px]"
              />
            </label>
            <label className="block space-y-1.5 text-[13px]">
              <span className="text-[#5A554C]">{t('reason')}</span>
              <textarea
                required
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full p-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px]"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="h-[52px] px-8 bg-[#171614] text-[#F6F2EA] text-[14px] maat-transition hover:opacity-90 cursor-pointer"
            >
              {t('submit')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
