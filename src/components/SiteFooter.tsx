'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { MaatMark } from '@/components/MaatMark';
import { DEPARTMENTS } from '@/lib/departments-catalog';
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
    <footer className="w-full border-t border-gold bg-green-deep text-ivory mt-20">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-16 lg:py-20 space-y-14 text-[14px] text-ivory/80">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Column 1: Departments */}
          <div className="space-y-4">
            <h2
              className={`text-[14px] text-gold font-normal ${
                locale === 'en' ? 'uppercase tracking-[0.08em]' : ''
              }`}
            >
              {t('colCollection')}
            </h2>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/collection"
                  className="hover:text-gold maat-transition"
                >
                  {locale === 'ar' ? 'كل الأقسام' : 'All departments'}
                </Link>
              </li>
              {DEPARTMENTS.map((dept) => (
                <li key={dept.id}>
                  <Link
                    href={`/collection?category=${dept.id}`}
                    className="hover:text-gold maat-transition"
                  >
                    {locale === 'ar' ? dept.ar : dept.en}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: The House */}
          <div className="space-y-4">
            <h2
              className={`text-[14px] text-gold font-normal ${
                locale === 'en' ? 'uppercase tracking-[0.08em]' : ''
              }`}
            >
              {t('colHouse')}
            </h2>
            <ul className="space-y-2.5">
              <li>
                <Link href="/about" className="hover:text-gold maat-transition">
                  {t('about')}
                </Link>
              </li>
              <li>
                <Link href="/demand" className="hover:text-gold maat-transition">
                  {t('demand')}
                </Link>
              </li>
              <li>
                <Link
                  href="/size-guide"
                  className="hover:text-gold maat-transition"
                >
                  {t('sizeGuide')}
                </Link>
              </li>
              <li>
                <Link
                  href="/policies"
                  className="hover:text-gold maat-transition"
                >
                  {t('policies')}
                </Link>
              </li>
              <li>
                <Link
                  href="/returns"
                  className="hover:text-gold maat-transition"
                >
                  {t('returns')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Assistance */}
          <div className="space-y-4">
            <h2
              className={`text-[14px] text-gold font-normal ${
                locale === 'en' ? 'uppercase tracking-[0.08em]' : ''
              }`}
            >
              {t('colHelp')}
            </h2>
            <ul className="space-y-2.5">
              <li>
                <Link href="/help" className="hover:text-gold maat-transition">
                  {t('helpPage')}
                </Link>
              </li>
              <li>
                <Link
                  href="/tracking"
                  className="hover:text-gold maat-transition"
                >
                  {t('tracking')}
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-gold maat-transition">
                  {t('faq')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Legal Identity */}
          <div className="space-y-4">
            <h2
              className={`text-[14px] text-gold font-normal ${
                locale === 'en' ? 'uppercase tracking-[0.08em]' : ''
              }`}
            >
              {t('colContact')}
            </h2>
            <ul className="space-y-2.5 text-[14px]">
              <li>
                <Link
                  href="/contact"
                  className="hover:text-gold maat-transition"
                >
                  {t('contactPage')}
                </Link>
              </li>
              {settings.supportEmail && (
                <li>
                  <a
                    href={`mailto:${settings.supportEmail}`}
                    className="hover:text-gold maat-transition break-all"
                  >
                    {settings.supportEmail}
                  </a>
                </li>
              )}
              {settings.phone && (
                <li dir="ltr" className="text-start">
                  <a
                    href={`tel:${settings.phone}`}
                    className="hover:text-gold maat-transition tabular-nums"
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
                    className="text-ivory border-b border-gold pb-0.5 hover:text-gold maat-transition"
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

        <div className="border-t border-gold/40 pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[14px]">
          <MaatMark locale={locale} size={24} inverted />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-ivory/75">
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
