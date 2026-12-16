'use client';

import { useTranslations } from 'next-intl';

export default function PoliciesPage() {
  const t = useTranslations('policies');

  const sections = [
    { title: t('deliveryTitle'), body: t('deliveryBody') },
    { title: t('returnsTitle'), body: t('returnsBody') },
    { title: t('privacyTitle'), body: t('privacyBody') },
    { title: t('termsTitle'), body: t('termsBody') },
  ];

  return (
    <div className="mx-auto max-w-[760px] px-4 sm:px-8 py-10 sm:py-16 space-y-10">
      <h1 className="text-[28px] font-normal text-[#171614] border-b border-[rgba(23,22,20,0.14)] pb-6">
        {t('title')}
      </h1>

      <div className="divide-y divide-[rgba(23,22,20,0.14)]">
        {sections.map((section) => (
          <section key={section.title} className="py-8 space-y-2">
            <h2 className="text-[17px] font-normal text-[#171614]">
              {section.title}
            </h2>
            <p className="text-[14px] leading-[1.8] text-[#5A554C]">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
