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
    path: '/demand',
    titleAr: 'طلب خاص | ماعت · MAAT',
    titleEn: 'Request Object | MAAT · ماعت',
    descAr: 'اطلب توفير قطعة غير متاحة حالياً في الكتالوج بموعد وصول وسعر محددين.',
    descEn: 'Request an unstocked object with verified sourcing and shortest shipping time.',
  });
}

export default function DemandLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
