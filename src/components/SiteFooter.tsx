'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import type { Locale } from '@/types/maat';

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = useTranslations('footer');
  void locale;

  return (
    <footer className="w-full border-t border-[rgba(23,22,20,0.14)] bg-[#F6F2EA] mt-20">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-12 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 text-[13px] text-[#5A554C]">
        <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
          <Link
            href="/collection"
            className="hover:text-[#171614] maat-transition whitespace-nowrap"
          >
            {locale === 'ar' ? 'المجموعة' : 'Collection'}
          </Link>
          <Link
            href="/demand"
            className="hover:text-[#171614] maat-transition whitespace-nowrap"
          >
            {t('demand')}
          </Link>
          <Link
            href="/tracking"
            className="hover:text-[#171614] maat-transition whitespace-nowrap"
          >
            {t('tracking')}
          </Link>
          <Link
            href="/returns"
            className="hover:text-[#171614] maat-transition whitespace-nowrap"
          >
            {t('returns')}
          </Link>
          <Link
            href="/about"
            className="hover:text-[#171614] maat-transition whitespace-nowrap"
          >
            {t('about')}
          </Link>
          <Link
            href="/policies"
            className="hover:text-[#171614] maat-transition whitespace-nowrap"
          >
            {t('policies')}
          </Link>
          <a
            href="/admin"
            className="hover:text-[#171614] maat-transition whitespace-nowrap"
          >
            {t('admin')}
          </a>
        </div>

        <p className="text-[#5A554C] whitespace-nowrap">{t('copyright')}</p>
      </div>
    </footer>
  );
}
