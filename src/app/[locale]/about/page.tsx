'use client';

import { useTranslations } from 'next-intl';
import { ResilientImage } from '@/components/ResilientImage';

export default function AboutPage() {
  const t = useTranslations('about');
  const contact = process.env.NEXT_PUBLIC_SUPPORT_PHONE || 'maategypt17@gmail.com';

  return (
    <div className="mx-auto max-w-[960px] px-4 sm:px-8 py-10 sm:py-16 space-y-12">
      <div className="border-b border-[rgba(23,22,20,0.14)] pb-6 space-y-2">
        <h1 className="text-[28px] font-normal text-[#171614]">{t('title')}</h1>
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
        <div className="md:col-span-7 space-y-5 text-[15px] leading-[1.8] text-[#171614]">
          <p>{t('p1')}</p>
          <p>{t('p2')}</p>
        </div>
        <dl className="md:col-span-5 border-t md:border-t-0 md:border-s border-[rgba(23,22,20,0.14)] pt-6 md:pt-0 md:ps-8 space-y-6 text-[14px]">
          <div className="space-y-1">
            <dt className="text-[#5A554C]">{t('originLabel')}</dt>
            <dd className="text-[#171614]">{t('originValue')}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-[#5A554C]">{t('contactLabel')}</dt>
            <dd className="text-[#171614] tabular-nums">{contact}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
