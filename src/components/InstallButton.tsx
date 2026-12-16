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
        className={`min-h-[44px] inline-flex items-center gap-1.5 text-[13px] font-normal text-[#171614] hover:text-[#785A32] maat-transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#785A32] ${className}`}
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
          className="fixed inset-0 z-50 bg-[#171614]/45 flex items-center justify-center p-4"
        >
          <div className="max-w-sm w-full bg-[#F6F2EA] text-[#171614] border border-[rgba(23,22,20,0.22)] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[rgba(23,22,20,0.14)] pb-3">
              <h2 className="text-[16px] font-normal text-[#171614]">
                {t('iosInstallTitle')}
              </h2>
              <button
                type="button"
                aria-label={t('iosInstallClose')}
                onClick={() => setIosSheetOpen(false)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#5A554C] hover:text-[#171614] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#785A32]"
              >
                <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-start gap-3 text-[14px] leading-[1.7] text-[#171614]">
              <Share
                className="w-4 h-4 mt-1 shrink-0 text-[#785A32]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <p>{t('iosInstallBody')}</p>
            </div>

            <button
              type="button"
              onClick={() => setIosSheetOpen(false)}
              className="w-full min-h-[44px] border border-[#171614] text-[#171614] text-[13px] font-normal hover:bg-[#171614] hover:text-[#F6F2EA] maat-transition cursor-pointer focus-visible:outline-2 focus-visible:outline-[#785A32]"
            >
              {t('iosInstallClose')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
