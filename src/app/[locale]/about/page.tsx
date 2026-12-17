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
    <div className="mx-auto max-w-[960px] px-4 sm:px-8 py-10 sm:py-16 space-y-12">
      <div className="border-b border-[rgba(23,22,20,0.14)] pb-6 space-y-2">
        <h1 className="font-display text-[32px] font-normal text-[#171614]">
          {t('title')}
        </h1>
        <p className="text-[16px] text-[#785A32]">{t('lead')}</p>
      </div>

      <div className="aspect-[16/9] w-full bg-[#EFEAE0] overflow-hidden">
        <ResilientImage
          src="/images/sand-study.jpg"
          alt={t('title')}
          priority
          className="w-full h-full object-cover"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-7 space-y-6 text-[15px] leading-[1.8] text-[#171614]">
          <p>{t('p1')}</p>
          <p>{t('p2')}</p>

          <div className="border-t border-[rgba(23,22,20,0.14)] pt-6 space-y-2">
            <h2 className="font-display text-[22px] font-normal text-[#171614]">
              {t('visitTitle')}
            </h2>
            <p className="text-[14px] text-[#5A554C] leading-[1.75]">
              {t('visitBody')}
            </p>
          </div>
        </div>

        <dl className="md:col-span-5 border-t md:border-t-0 md:border-s border-[rgba(23,22,20,0.14)] pt-6 md:pt-0 md:ps-8 space-y-6 text-[14px]">
          <div className="space-y-1">
            <dt className="text-[#5A554C]">{t('originLabel')}</dt>
            <dd className="text-[#171614]">{address}</dd>
          </div>

          {workingHours && (
            <div className="space-y-1">
              <dt className="text-[#5A554C]">{t('hoursLabel')}</dt>
              <dd className="text-[#171614]">{workingHours}</dd>
            </div>
          )}

          {(settings.supportEmail || settings.phone || settings.whatsappNumber) && (
            <div className="space-y-2">
              <dt className="text-[#5A554C]">{t('contactLabel')}</dt>
              {settings.supportEmail && (
                <dd>
                  <a
                    href={`mailto:${settings.supportEmail}`}
                    className="text-[#171614] underline break-all"
                  >
                    {settings.supportEmail}
                  </a>
                </dd>
              )}
              {settings.phone && (
                <dd dir="ltr" className="text-start">
                  <a
                    href={`tel:${settings.phone}`}
                    className="text-[#171614] tabular-nums"
                  >
                    {settings.phone}
                  </a>
                </dd>
              )}
              {settings.whatsappNumber && (
                <dd className="pt-1">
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
