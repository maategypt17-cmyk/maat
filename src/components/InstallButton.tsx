'use client';

import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import type { Locale } from '@/types/maat';

export function InstallButton({
  locale,
  className = '',
  onTrigger,
}: {
  locale: Locale;
  className?: string;
  onTrigger?: () => void;
}) {
  const t = useTranslations('nav');
  const { isInstallable, isInstalled, iosSheetOpen, setIosSheetOpen, install } =
    usePWAInstall();

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || isInstalled || !isInstallable) {
    return null;
  }

  const label = t('install');
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  const handleClick = async () => {
    onTrigger?.();
    await install();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label={label}
        data-testid="pwa-install-button"
        className={`min-h-[44px] inline-flex items-center gap-1.5 text-[14px] font-normal text-green hover:text-gold maat-transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-1 focus-visible:outline-gold ${className}`}
      >
        <Download
          className="w-3.5 h-3.5 shrink-0"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <span>{label}</span>
      </button>

      {iosSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('iosInstallTitle')}
          dir={dir}
          data-testid="ios-install-sheet"
          className="fixed inset-0 z-50 bg-green-deep/60 flex items-center justify-center p-4"
        >
          <div className="max-w-sm w-full bg-ivory text-ink border border-line p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="font-display text-[20px] font-normal text-green">
                {t('iosInstallTitle')}
              </h2>
              <button
                type="button"
                aria-label={t('iosInstallClose')}
                onClick={() => setIosSheetOpen(false)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-muted hover:text-gold maat-transition cursor-pointer focus-visible:outline-1 focus-visible:outline-gold"
              >
                <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-start gap-3 text-[15px] leading-[1.8] text-ink">
              <Share
                className="w-4 h-4 mt-1.5 shrink-0 text-green"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <p>{t('iosInstallBody')}</p>
            </div>

            <button
              type="button"
              onClick={() => setIosSheetOpen(false)}
              className="w-full min-h-[44px] maat-btn-secondary text-[14px] font-normal cursor-pointer focus-visible:outline-1 focus-visible:outline-gold"
            >
              {t('iosInstallClose')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
