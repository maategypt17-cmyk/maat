import type { Metadata } from 'next';
import { buildLocaleMetadata } from '@/lib/seo';
import type { Locale } from '@/types/maat';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildLocaleMetadata({
    locale: (locale === 'en' ? 'en' : 'ar') as Locale,
    path: '/policies',
    titleAr: 'السياسات والشروط | ماعت · MAAT',
    titleEn: 'Policies & Terms | MAAT · ماعت',
    descAr: 'سياسات التوصيل والاسترجاع والخصوصية وشروط البيع في ماعت.',
    descEn: 'Delivery, returns, privacy, and terms of sale at MAAT.',
  });
}

export default function PoliciesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
