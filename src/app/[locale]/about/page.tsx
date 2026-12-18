'use client';

import { useTranslations } from 'next-intl';
import { useStore } from '@/components/StoreProvider';
import { ResilientImage } from '@/components/ResilientImage';
import { WhatsAppButton } from '@/components/WhatsAppButton';

export default function AboutPage() {
  const t = useTranslations('about');
  const { locale, settings } = useStore();

  const address =
    (locale === 'ar' ? settings.addressAr : settings.addressEn) ||
    t('originValue');
  const workingHours =
    locale === 'ar' ? settings.workingHoursAr : settings.workingHoursEn;

  return (
    <div className="mx-auto max-w-[1040px] px-4 sm:px-8 py-14 sm:py-24 space-y-16">
      <div className="border-b border-line pb-8 space-y-3">
        <h1 className="font-display text-[36px] sm:text-[52px] font-normal text-green leading-[1.12]">
          {t('title')}
        </h1>
        <p className="text-[17px] text-muted max-w-[60ch]">{t('lead')}</p>
      </div>

      <div className="aspect-[16/9] w-full bg-line/40 overflow-hidden">
        <ResilientImage
          src="/fashion/about-banner.jpg"
          alt={t('title')}
          priority
          className="w-full h-full object-cover"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
        <div className="md:col-span-7 space-y-7 text-[16px] sm:text-[17px] leading-[1.9] text-ink max-w-[60ch]">
          <p>{t('p1')}</p>
          <p>{t('p2')}</p>

          <div className="border-t border-gold/60 pt-8 space-y-3">
            <h2 className="font-display text-[28px] font-normal text-green">
              {t('visitTitle')}
            </h2>
            <p className="text-[16px] text-muted leading-[1.9]">
              {t('visitBody')}
            </p>
          </div>
        </div>

        <dl className="md:col-span-5 border-t md:border-t-0 md:border-s border-line pt-8 md:pt-0 md:ps-10 space-y-7 text-[15px]">
          <div className="space-y-1.5">
            <dt className="text-[13px] text-gold tracking-[0.06em]">{t('originLabel')}</dt>
            <dd className="text-ink">{address}</dd>
          </div>

          {workingHours && (
            <div className="space-y-1.5">
              <dt className="text-[13px] text-gold tracking-[0.06em]">{t('hoursLabel')}</dt>
              <dd className="text-ink">{workingHours}</dd>
            </div>
          )}

          {(settings.supportEmail || settings.phone || settings.whatsappNumber) && (
            <div className="space-y-2.5">
              <dt className="text-[13px] text-gold tracking-[0.06em]">{t('contactLabel')}</dt>
              {settings.supportEmail && (
                <dd>
                  <a
                    href={`mailto:${settings.supportEmail}`}
                    className="text-green underline hover:text-gold maat-transition break-all"
                  >
                    {settings.supportEmail}
                  </a>
                </dd>
              )}
              {settings.phone && (
                <dd dir="ltr" className="text-start">
                  <a
                    href={`tel:${settings.phone}`}
                    className="text-green hover:text-gold maat-transition tabular-nums"
                  >
                    {settings.phone}
                  </a>
                </dd>
              )}
              {settings.whatsappNumber && (
                <dd className="pt-2">
                  <WhatsAppButton />
                </dd>
              )}
            </div>
          )}
        </dl>
      </div>
    </div>
  );
}
