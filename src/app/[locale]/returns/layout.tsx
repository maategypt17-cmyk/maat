import type { Metadata } from 'next';
import { buildLocaleMetadata } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildLocaleMetadata({
    locale: locale === 'en' ? 'en' : 'ar',
    path: '/returns',
    titleAr: 'الاسترجاع والاستبدال | ماعت',
    titleEn: 'Returns & Exchanges | MAAT',
    descAr: 'حق الاسترجاع خلال 14 يوماً من الاستلام وتقديم طلب استرجاع مباشر.',
    descEn: '14-day return window from delivery and direct return notice submission.',
  });
}

export default function ReturnsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
