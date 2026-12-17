'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';

export default function CollectionError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('errors');

  useEffect(() => {
    console.error('Collection route error:', error);
  }, [error]);

  return (
    <div className="mx-auto max-w-[680px] px-4 sm:px-8 py-24 text-center space-y-6">
      <h1 className="font-display text-[28px] sm:text-[32px] font-normal text-[#171614]">
        {t('collectionTitle')}
      </h1>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => reset()}
          className="h-12 px-8 bg-[#171614] text-[#F6F2EA] text-[14px] cursor-pointer maat-transition hover:opacity-90"
        >
          {t('retry')}
        </button>
        <Link
          href="/"
          className="h-12 px-8 border border-[rgba(23,22,20,0.28)] text-[#171614] text-[14px] inline-flex items-center maat-transition hover:border-[#171614]"
        >
          {t('backHome')}
        </Link>
      </div>
    </div>
  );
}
