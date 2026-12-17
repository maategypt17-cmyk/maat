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
    locale: locale === 'en' ? 'en' : 'ar',
    path: '/bag',
    titleAr: 'حقيبة المشتريات | ماعت',
    titleEn: 'Shopping Bag | MAAT',
    descAr: 'راجع القطع المختارة وتكلفة الشحن التقديرية قبل إتمام الطلب.',
    descEn: 'Review your selected objects and estimated delivery before checkout.',
    noIndex: true,
  });
}

export default function BagLayout({ children }: { children: React.ReactNode }) {
  return children;
}
