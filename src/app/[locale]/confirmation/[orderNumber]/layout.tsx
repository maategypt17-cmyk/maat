import type { Metadata } from 'next';
import { buildLocaleMetadata } from '@/lib/seo';
import type { Locale } from '@/types/maat';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; orderNumber: string }>;
}): Promise<Metadata> {
  const { locale, orderNumber } = await params;
  return buildLocaleMetadata({
    locale: (locale === 'en' ? 'en' : 'ar') as Locale,
    path: `/confirmation/${orderNumber}`,
    titleAr: 'تأكيد الطلب | ماعت · MAAT',
    titleEn: 'Order Confirmation | MAAT · ماعت',
    descAr: 'ملخص تأكيد الطلب ورقم المرجع وموعد الوصول الموعود.',
    descEn: 'Order confirmation summary, reference code, and promised arrival date.',
  });
}

export default function ConfirmationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
