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
    path: '/collection',
    titleAr: 'المجموعة | ماعت · MAAT',
    titleEn: 'Collection | MAAT · ماعت',
    descAr: 'تصفح القطع المنشورة في ماعت مع التصفية حسب الفئة والسعر والمقاس ووجهة التوصيل.',
    descEn: 'Explore curated live objects at MAAT with category, price, size, and delivery filtering.',
  });
}

export default function CollectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
