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
    path: '/checkout',
    titleAr: 'إتمام الطلب | ماعت',
    titleEn: 'Checkout | MAAT',
    descAr: 'أدخل بيانات التوصيل واختر وسيلة الشحن والدفع لإصدار طلبك.',
    descEn: 'Enter your delivery details and confirm your MAAT order.',
    noIndex: true,
  });
}

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
