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
    path: '/policies',
    titleAr: 'السياسات والشروط | ماعت',
    titleEn: 'Policies & Terms | MAAT',
    descAr: 'سياسات التوصيل والاسترجاع خلال 14 يوماً والخصوصية وشروط البيع في دار ماعت.',
    descEn: 'Delivery, 14-day returns, privacy policy, and terms of sale for MAAT in Cairo.',
  });
}

export default function PoliciesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
