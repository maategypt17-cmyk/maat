'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useStore } from '@/components/StoreProvider';

export default function SizeGuidePage() {
  const t = useTranslations('sizeGuide');
  const tProd = useTranslations('product');
  const { settings } = useStore();

  const rows = [
    {
      cat: t('row1Cat'),
      dim: t('row1Dim'),
      place: t('row1Place'),
    },
    {
      cat: t('row2Cat'),
      dim: t('row2Dim'),
      place: t('row2Place'),
    },
    {
      cat: t('row3Cat'),
      dim: t('row3Dim'),
      place: t('row3Place'),
    },
    {
      cat: t('row4Cat'),
      dim: t('row4Dim'),
      place: t('row4Place'),
    },
  ];

  const whatsappDigits = settings.whatsappNumber.replace(/\D/g, '');

  return (
    <div className="mx-auto max-w-[960px] px-4 sm:px-8 py-14 space-y-12">
      <div className="space-y-3 border-b border-[rgba(23,22,20,0.14)] pb-8">
        <h1 className="font-display text-[32px] font-normal text-[#171614]">
          {t('title')}
        </h1>
        <p className="text-[15px] leading-[1.7] text-[#5A554C] max-w-2xl">
          {t('subtitle')}
        </p>
      </div>

      <div className="overflow-x-auto border-b border-[rgba(23,22,20,0.14)]">
        <table className="w-full text-start border-collapse text-[14px]">
          <thead>
            <tr className="border-b border-[rgba(23,22,20,0.2)] text-[#5A554C] text-[13px]">
              <th className="py-3 pe-4 font-normal text-start">{t('tableCategory')}</th>
              <th className="py-3 px-4 font-normal text-start">{t('tableDimensions')}</th>
              <th className="py-3 ps-4 font-normal text-start">{t('tablePlacement')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[rgba(23,22,20,0.12)]">
            {rows.map((r) => (
              <tr key={r.cat}>
                <td className="py-4 pe-4 text-[#171614] font-medium">{r.cat}</td>
                <td className="py-4 px-4 text-[#171614] tabular-nums">{r.dim}</td>
                <td className="py-4 ps-4 text-[#5A554C]">{r.place}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="bg-[#EFEAE0] p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-[22px] font-normal text-[#171614]">
          {t('adviceTitle')}
        </h2>
        <p className="text-[15px] leading-[1.7] text-[#5A554C]">
          {t('adviceBody')}
        </p>
        <p className="text-[14px] text-[#785A32]">
          {tProd('sizeGuideWhatsappNote')}
          {whatsappDigits && (
            <>
              {' '}
              <a
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-[#171614]"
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
          className="inline-flex h-12 px-7 bg-[#171614] text-[#F6F2EA] text-[14px] items-center hover:opacity-90"
        >
          {t('backToCollection')}
        </Link>
      </div>
    </div>
  );
}
