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
    path: '/size-guide',
    titleAr: 'دليل المقاسات والأبعاد | ماعت',
    titleEn: 'Dimensions & Size Guide | MAAT',
    descAr: 'دليل الأبعاد بالسنتيمتر ومقترحات التوزيع لقطع دار ماعت.',
    descEn: 'Centimetre dimensions guide and placement proportions for MAAT objects.',
  });
}

export default function SizeGuideLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
