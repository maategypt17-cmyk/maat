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
    path: '/bag',
    titleAr: 'حقيبة المشتريات | ماعت · MAAT',
    titleEn: 'Shopping Bag | MAAT · ماعت',
    descAr: 'مراجعة القطع المختارة وتقدير الشحن والوصول قبل إتمام الطلب.',
    descEn: 'Review selected objects and estimated delivery before checkout.',
  });
}

export default function BagLayout({ children }: { children: React.ReactNode }) {
  return children;
}
