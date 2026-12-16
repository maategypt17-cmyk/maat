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
    path: '/returns',
    titleAr: 'الاسترجاع والاستبدال | ماعت · MAAT',
    titleEn: 'Returns & Exchanges | MAAT · ماعت',
    descAr: 'سياسة وطلبات الاسترجاع خلال 14 يوماً من الاستلام.',
    descEn: '14-day return window and direct return request submission.',
  });
}

export default function ReturnsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
