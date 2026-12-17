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
    path: '/tracking',
    titleAr: 'تتبع الطلب | ماعت',
    titleEn: 'Order Tracking | MAAT',
    descAr: 'تحقق من حالة طلبك وموعد وصوله الموعود باستخدام رقم الطلب وآخر ٤ أرقام من الهاتف.',
    descEn: 'Check live order fulfilment and promised delivery date with your order number and phone suffix.',
  });
}

export default function TrackingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
