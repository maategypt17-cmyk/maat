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
    path: '/help',
    titleAr: 'مركز المساعدة | ماعت',
    titleEn: 'Help Centre | MAAT',
    descAr: 'كل ما تحتاجينه في صفحة واحدة: التوصيل، الدفع عند الاستلام، الاسترجاع، المقاسات، وطلب قطعة خاصة.',
    descEn: 'Everything in one scroll: delivery windows, COD rules, 14-day returns, sizing, and custom requests.',
  });
}

export default function HelpLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
