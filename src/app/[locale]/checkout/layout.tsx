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
    path: '/checkout',
    titleAr: 'إتمام الطلب | ماعت · MAAT',
    titleEn: 'Checkout | MAAT · ماعت',
    descAr: 'إتمام الطلب واختيار سرعة الشحن والدفع عند الاستلام داخل مصر.',
    descEn: 'Complete your order, select shipping speed, and pay cash on delivery.',
  });
}

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
