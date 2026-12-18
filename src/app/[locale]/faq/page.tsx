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
    <div className="mx-auto max-w-[820px] px-4 sm:px-8 py-14 sm:py-24 space-y-12">
      <div className="border-b border-line pb-8 space-y-3">
        <h1 className="font-display text-[34px] sm:text-[46px] font-normal text-green leading-[1.15]">
          {t('title')}
        </h1>
        <p className="text-[16px] leading-[1.9] text-muted max-w-[60ch]">
          {t('subtitle')}
        </p>
      </div>

      <div className="divide-y divide-line border-b border-line">
        {items.map((item, idx) => (
          <details key={item.q} open={idx === 0} className="py-6 group">
            <summary className="flex items-center justify-between gap-4 font-display text-[20px] text-green hover:text-gold maat-transition cursor-pointer list-none">
              <span>{item.q}</span>
              <span className="text-gold text-[20px] shrink-0">+</span>
            </summary>
            <p className="pt-4 text-[16px] leading-[1.9] text-muted max-w-[60ch]">
              {item.a}
            </p>
          </details>
        ))}
      </div>

      <div className="flex flex-wrap gap-4 pt-2 text-[14px]">
        <Link
          href="/collection"
          className="maat-btn-primary px-8 inline-flex items-center"
        >
          {tNav('collection')}
        </Link>
        <Link
          href="/tracking"
          className="maat-btn-secondary px-8 inline-flex items-center"
        >
          {tNav('tracking')}
        </Link>
      </div>
    </div>
  );
}
