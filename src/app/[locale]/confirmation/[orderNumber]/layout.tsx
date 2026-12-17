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
    path: '/confirmation',
    titleAr: 'تأكيد الطلب | ماعت',
    titleEn: 'Order Confirmation | MAAT',
    descAr: 'ملخص تأكيد الطلب وموعد الوصول الموعود.',
    descEn: 'Order confirmation summary and promised delivery date.',
    noIndex: true,
  });
}

export default function ConfirmationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
