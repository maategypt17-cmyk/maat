'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';

export default function FaqPage() {
  const t = useTranslations('faq');
  const tNav = useTranslations('nav');

  const items = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
    q: t(`q${n}` as never),
    a: t(`a${n}` as never),
  }));

  return (
    <div className="mx-auto max-w-[820px] px-4 sm:px-8 py-12 sm:py-16 space-y-10">
      <div className="border-b border-[rgba(23,22,20,0.14)] pb-6 space-y-2">
        <h1 className="font-display text-[32px] font-normal text-[#171614]">
          {t('title')}
        </h1>
        <p className="text-[15px] leading-[1.7] text-[#5A554C]">
          {t('subtitle')}
        </p>
      </div>

      <div className="divide-y divide-[rgba(23,22,20,0.14)] border-b border-[rgba(23,22,20,0.14)]">
        {items.map((item, idx) => (
          <details key={item.q} open={idx === 0} className="py-5 group">
            <summary className="flex items-center justify-between gap-4 text-[16px] text-[#171614] cursor-pointer list-none">
              <span>{item.q}</span>
              <span className="text-[#5A554C] text-[18px] shrink-0">+</span>
            </summary>
            <p className="pt-3 text-[14px] leading-[1.8] text-[#5A554C] max-w-[65ch]">
              {item.a}
            </p>
          </details>
        ))}
      </div>

      <div className="flex flex-wrap gap-4 pt-2 text-[14px]">
        <Link
          href="/collection"
          className="h-11 px-6 bg-[#171614] text-[#F6F2EA] inline-flex items-center"
        >
          {tNav('collection')}
        </Link>
        <Link
          href="/tracking"
          className="h-11 px-6 border border-[rgba(23,22,20,0.22)] text-[#171614] inline-flex items-center"
        >
          {tNav('tracking')}
        </Link>
      </div>
    </div>
  );
}
