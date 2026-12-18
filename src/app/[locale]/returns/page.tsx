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
    <div className="mx-auto max-w-[780px] px-4 sm:px-8 py-14 sm:py-24 space-y-12">
      <div className="border-b border-line pb-8 space-y-3">
        <h1 className="font-display text-[34px] sm:text-[46px] font-normal text-green leading-[1.15]">
          {t('title')}
        </h1>
        <p className="text-[16px] leading-[1.9] text-muted max-w-[60ch]">{t('lead')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 border-b border-line pb-10">
        <div className="space-y-2.5">
          <h2 className="font-display text-[22px] font-normal text-green">
            {t('rule1Title')}
          </h2>
          <p className="text-[15px] leading-[1.9] text-muted">
            {t('rule1Body')}
          </p>
        </div>
        <div className="space-y-2.5">
          <h2 className="font-display text-[22px] font-normal text-green">
            {t('rule2Title')}
          </h2>
          <p className="text-[15px] leading-[1.9] text-muted">
            {t('rule2Body')}
          </p>
        </div>
      </div>

      {(settings.supportEmail || settings.phone || settings.whatsappNumber) && (
        <div className="text-[15px] space-y-2.5">
          <p className="text-[13px] text-gold tracking-[0.06em]">{t('contactLabel')}</p>
          {settings.supportEmail && (
            <p>
              <a
                href={`mailto:${settings.supportEmail}`}
                className="text-green underline hover:text-gold maat-transition"
              >
                {settings.supportEmail}
              </a>
            </p>
          )}
          {settings.phone && (
            <p dir="ltr" className="text-start text-green tabular-nums">
              {settings.phone}
            </p>
          )}
          <div className="pt-1">
            <WhatsAppButton />
          </div>
        </div>
      )}

      <div className="border-t border-gold/60 pt-10 space-y-7">
        <h2 className="font-display text-[28px] font-normal text-green">
          {t('formTitle')}
        </h2>

        {submittedOrder ? (
          <p className="text-[16px] text-green border-t border-b border-gold py-5">
            {t('submitted', { orderNumber: submittedOrder })}
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('orderNumber')}</span>
              <input
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                className="maat-input"
              />
            </label>
            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('phone')}</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="maat-input"
              />
            </label>
            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('reason')}</span>
              <textarea
                required
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="maat-input h-auto py-3"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="maat-btn-primary px-9 text-[14px] disabled:opacity-50 cursor-pointer"
            >
              {t('submit')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
