'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { MaatMark } from '@/components/MaatMark';
import type { Locale } from '@/types/maat';

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = useTranslations('footer');
  const { settings } = useStore();

  const legalIdentity =
    (locale === 'ar' ? settings.legalNameAr : settings.legalNameEn) ||
    t('legalIdentityFallback');
  const address = locale === 'ar' ? settings.addressAr : settings.addressEn;
  const workingHours =
    locale === 'ar' ? settings.workingHoursAr : settings.workingHoursEn;

  return (
    <footer className="w-full border-t border-[rgba(23,22,20,0.14)] bg-[#F6F2EA] mt-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-14 space-y-12 text-[14px] text-[#5A554C]">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Column 1: Collection */}
          <div className="space-y-3">
            <h2 className="text-[12px] tracking-[0.16em] text-[#785A32] uppercase">
              {t('colCollection')}
            </h2>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/collection"
                  className="hover:text-[#171614] maat-transition"
                >
                  {locale === 'ar' ? 'المجموعة' : 'Collection'}
                </Link>
              </li>
              <li>
                <Link
                  href="/demand"
                  className="hover:text-[#171614] maat-transition"
                >
                  {t('demand')}
                </Link>
              </li>
              <li>
                <Link
                  href="/size-guide"
                  className="hover:text-[#171614] maat-transition"
                >
                  {t('sizeGuide')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: The House */}
          <div className="space-y-3">
            <h2 className="text-[12px] tracking-[0.16em] text-[#785A32] uppercase">
              {t('colHouse')}
            </h2>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/about"
                  className="hover:text-[#171614] maat-transition"
                >
                  {t('about')}
                </Link>
              </li>
              <li>
                <Link
                  href="/policies"
                  className="hover:text-[#171614] maat-transition"
                >
                  {t('policies')}
                </Link>
              </li>
              <li>
                <Link
                  href="/returns"
                  className="hover:text-[#171614] maat-transition"
                >
                  {t('returns')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Assistance */}
          <div className="space-y-3">
            <h2 className="text-[12px] tracking-[0.16em] text-[#785A32] uppercase">
              {t('colHelp')}
            </h2>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/tracking"
                  className="hover:text-[#171614] maat-transition"
                >
                  {t('tracking')}
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="hover:text-[#171614] maat-transition"
                >
                  {t('faq')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Legal Identity */}
          <div className="space-y-3">
            <h2 className="text-[12px] tracking-[0.16em] text-[#785A32] uppercase">
              {t('colContact')}
            </h2>
            <ul className="space-y-2 text-[13px]">
              {settings.supportEmail && (
                <li>
                  <a
                    href={`mailto:${settings.supportEmail}`}
                    className="hover:text-[#171614] break-all"
                  >
                    {settings.supportEmail}
                  </a>
                </li>
              )}
              {settings.phone && (
                <li dir="ltr" className="text-start">
                  <a
                    href={`tel:${settings.phone}`}
                    className="hover:text-[#171614] tabular-nums"
                  >
                    {settings.phone}
                  </a>
                </li>
              )}
              {settings.whatsappNumber && (
                <li>
                  <a
                    href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#785A32] hover:text-[#171614] underline"
                  >
                    {t('whatsapp')}
                  </a>
                </li>
              )}
              {address && <li>{address}</li>}
              {workingHours && <li>{workingHours}</li>}
            </ul>
          </div>
        </div>

        <div className="border-t border-[rgba(23,22,20,0.14)] pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[13px]">
          <MaatMark locale={locale} size={24} />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[#5A554C]">
            <span>{legalIdentity}</span>
            {settings.commercialRegister && (
              <span className="tabular-nums">
                {t('commercialRegLabel')}: {settings.commercialRegister}
              </span>
            )}
            {settings.taxId && (
              <span className="tabular-nums">
                {t('taxIdLabel')}: {settings.taxId}
              </span>
            )}
            <span>{t('copyright')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
