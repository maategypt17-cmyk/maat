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
    path: '/tracking',
    titleAr: 'تتبع الطلب | ماعت · MAAT',
    titleEn: 'Order Tracking | MAAT · ماعت',
    descAr: 'تتبع حالة طلبك وموعد التسليم الموعود باستخدام رقم الطلب وآخر ٤ أرقام من الهاتف.',
    descEn: 'Track live order status and promised delivery date with order number and phone suffix.',
  });
}

export default function TrackingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
