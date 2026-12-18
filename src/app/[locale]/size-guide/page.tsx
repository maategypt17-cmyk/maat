'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';
import {
  DEPARTMENTS,
  DEPARTMENT_SIZE_CHARTS,
} from '@/lib/departments-catalog';

export default function SizeGuidePage() {
  const t = useTranslations('sizeGuide');
  const tProd = useTranslations('product');
  const { locale, settings } = useStore();

  const whatsappDigits = settings.whatsappNumber.replace(/\D/g, '');

  return (
    <div className="mx-auto max-w-[960px] px-4 sm:px-8 py-14 sm:py-24 space-y-14">
      <div className="space-y-3 border-b border-line pb-8">
        <h1 className="font-display text-[34px] sm:text-[46px] font-normal text-green leading-[1.15]">
          {t('title')}
        </h1>
        <p className="text-[16px] leading-[1.9] text-muted max-w-[60ch]">
          {t('subtitle')}
        </p>
      </div>

      <div className="space-y-12">
        {DEPARTMENTS.map((dept) => {
          const chart = DEPARTMENT_SIZE_CHARTS[dept.id];
          if (!chart) return null;
          return (
            <section key={dept.id} className="space-y-4">
              <h2 className="font-display text-[26px] sm:text-[30px] font-normal text-green">
                {locale === 'ar' ? chart.ar : chart.en}
              </h2>
              <div className="overflow-x-auto border-b border-line">
                <table className="w-full text-start border-collapse text-[14px]">
                  <thead>
                    <tr className="border-b border-gold/60 text-gold text-[13px]">
                      {chart.headers.map((header) => (
                        <th key={header} className="py-3.5 pe-4 font-normal text-start whitespace-nowrap">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {chart.rows.map((row) => (
                      <tr key={row[0]}>
                        {row.map((cell, idx) => (
                          <td
                            key={`${row[0]}-${idx}`}
                            className={`py-4 pe-4 tabular-nums ${
                              idx === 0
                                ? 'text-green'
                                : 'text-muted'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>

      <section className="border-t border-b border-gold py-8 space-y-4">
        <h2 className="font-display text-[26px] font-normal text-green">
          {t('adviceTitle')}
        </h2>
        <p className="text-[16px] leading-[1.9] text-muted max-w-[60ch]">
          {t('adviceBody')}
        </p>
        <p className="text-[14px] text-muted">
          {tProd('sizeGuideWhatsappNote')}
          {whatsappDigits && (
            <>
              {' '}
              <a
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-green hover:text-gold maat-transition"
              >
                WhatsApp
              </a>
            </>
          )}
        </p>
      </section>

      <div>
        <Link
          href="/collection"
          className="maat-btn-primary inline-flex px-8 text-[14px] items-center"
        >
          {t('backToCollection')}
        </Link>
      </div>
    </div>
  );
}
