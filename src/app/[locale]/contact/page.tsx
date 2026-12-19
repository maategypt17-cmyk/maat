'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import { WhatsAppButton } from '@/components/WhatsAppButton';

export default function ContactPage() {
  const t = useTranslations('contact');
  const tFooter = useTranslations('footer');
  const { locale, settings } = useStore();

  const legalIdentity =
    (locale === 'ar' ? settings.legalNameAr : settings.legalNameEn) || '';
  const address =
    (locale === 'ar' ? settings.addressAr : settings.addressEn) || '';
  const workingHours =
    (locale === 'ar' ? settings.workingHoursAr : settings.workingHoursEn) || '';

  const hasDirectChannel = Boolean(
    settings.supportEmail || settings.phone || settings.whatsappNumber,
  );

  return (
    <div className="mx-auto max-w-[1040px] px-4 sm:px-8 py-14 sm:py-24 space-y-14">
      <div className="border-b border-line pb-8 space-y-3">
        <h1 className="font-display text-[36px] sm:text-[52px] font-normal text-green leading-[1.12]">
          {t('title')}
        </h1>
        <p className="text-[17px] text-muted max-w-[60ch]">{t('subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
        <div className="md:col-span-7 space-y-8">
          <div className="space-y-4">
            <h2 className="font-display text-[26px] font-normal text-green">
              {t('directChannelsTitle')}
            </h2>

            {!hasDirectChannel ? (
              <p className="text-[15px] leading-[1.9] text-muted border-t border-b border-line py-5">
                {t('channelsPendingNotice')}
              </p>
            ) : (
              <dl className="divide-y divide-line border-t border-b border-line text-[15px]">
                {settings.supportEmail && (
                  <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <dt className="text-muted">{t('emailLabel')}</dt>
                    <dd>
                      <a
                        href={`mailto:${settings.supportEmail}`}
                        className="text-green border-b border-green hover:text-gold hover:border-gold maat-transition break-all"
                      >
                        {settings.supportEmail}
                      </a>
                    </dd>
                  </div>
                )}

                {settings.phone && (
                  <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <dt className="text-muted">{t('phoneLabel')}</dt>
                    <dd dir="ltr" className="text-start">
                      <a
                        href={`tel:${settings.phone}`}
                        className="text-green border-b border-green hover:text-gold hover:border-gold maat-transition tabular-nums"
                      >
                        {settings.phone}
                      </a>
                    </dd>
                  </div>
                )}

                {settings.whatsappNumber && (
                  <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <dt className="text-muted">{t('whatsappLabel')}</dt>
                    <dd>
                      <WhatsAppButton
                        label={t('whatsappCta')}
                        className="w-full sm:w-auto"
                      />
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </div>

          <div className="space-y-3 text-[15px] text-muted leading-[1.9]">
            <p>{t('responseNote')}</p>
            <div className="flex flex-wrap gap-6 pt-2">
              <Link
                href="/demand"
                className="text-green border-b border-green hover:text-gold hover:border-gold maat-transition"
              >
                {t('demandLink')}
              </Link>
              <Link
                href="/help"
                className="text-green border-b border-green hover:text-gold hover:border-gold maat-transition"
              >
                {t('helpLink')}
              </Link>
              <Link
                href="/tracking"
                className="text-green border-b border-green hover:text-gold hover:border-gold maat-transition"
              >
                {t('trackingLink')}
              </Link>
            </div>
          </div>
        </div>

        <aside className="md:col-span-5 border-t md:border-t-0 md:border-s border-line pt-8 md:pt-0 md:ps-10 space-y-6 text-[15px]">
          <div className="space-y-1.5">
            <h2 className="text-[13px] text-gold tracking-[0.06em]">
              {t('locationLabel')}
            </h2>
            <p className="text-ink">{address || t('locationFallback')}</p>
          </div>

          {workingHours && (
            <div className="space-y-1.5">
              <h2 className="text-[13px] text-gold tracking-[0.06em]">
                {t('hoursLabel')}
              </h2>
              <p className="text-ink">{workingHours}</p>
            </div>
          )}

          {(legalIdentity ||
            settings.commercialRegister ||
            settings.taxId) && (
            <div className="border-t border-line pt-6 space-y-2 text-[14px] text-muted">
              <h2 className="text-[13px] text-gold tracking-[0.06em]">
                {t('legalLabel')}
              </h2>
              {legalIdentity && <p className="text-ink">{legalIdentity}</p>}
              {settings.commercialRegister && (
                <p className="tabular-nums">
                  {tFooter('commercialRegLabel')}: {settings.commercialRegister}
                </p>
              )}
              {settings.taxId && (
                <p className="tabular-nums">
                  {tFooter('taxIdLabel')}: {settings.taxId}
                </p>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
