import type { Metadata } from 'next';
import { buildLocaleMetadata } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; orderNumber: string }>;
}): Promise<Metadata> {
  const { locale, orderNumber } = await params;
  return buildLocaleMetadata({
    locale: locale === 'en' ? 'en' : 'ar',
    path: `/order/${encodeURIComponent(orderNumber)}`,
    titleAr: 'تفاصيل تأكيد الطلب | ماعت',
    titleEn: 'Order Confirmation | MAAT',
    descAr: 'ملخص تأكيد الطلب وموعد الوصول الموعود.',
    descEn: 'Order confirmation summary and promised delivery date.',
    noIndex: true,
  });
}

export default function OrderConfirmationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
