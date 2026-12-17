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
    path: '/faq',
    titleAr: 'الأسئلة الشائعة | ماعت',
    titleEn: 'Frequently Asked Questions | MAAT',
    descAr: 'إجابات حول التسعير بالجنيه المصري، الشحن بأيام العمل، الاسترجاع خلال 14 يوماً، وطلبات التوفير.',
    descEn: 'Answers on Egyptian pound pricing, working-day delivery dates, 14-day returns, and bespoke requests.',
  });
}

export default function FaqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
