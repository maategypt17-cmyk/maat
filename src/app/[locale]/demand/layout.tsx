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
    path: '/demand',
    titleAr: 'اطلب قطعة محددة | ماعت',
    titleEn: 'Request an Object | MAAT',
    descAr:
      'سجّل مواصفات القطعة التي تبحث عنها لنبحث لك عن توفيرها بأقصر وقت شحن وسعر واضح.',
    descEn:
      'Submit the specifications of an unstocked object for direct sourcing with transparent lead times.',
  });
}

export default function DemandLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
