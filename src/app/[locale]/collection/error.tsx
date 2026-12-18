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
    <div className="mx-auto max-w-[680px] px-4 sm:px-8 py-28 text-center space-y-8">
      <h1 className="font-display text-[32px] sm:text-[40px] font-normal text-green leading-[1.15]">
        {t('collectionTitle')}
      </h1>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => reset()}
          className="maat-btn-primary px-8 text-[14px] cursor-pointer"
        >
          {t('retry')}
        </button>
        <Link
          href="/"
          className="maat-btn-secondary px-8 text-[14px] inline-flex items-center"
        >
          {t('backHome')}
        </Link>
      </div>
    </div>
  );
}
