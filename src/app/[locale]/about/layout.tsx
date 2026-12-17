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
    path: '/about',
    titleAr: 'عن الدار | ماعت',
    titleEn: 'About the House | MAAT',
    descAr: 'عن دار ماعت في القاهرة: الصدق والاتزان والنظام في الخامة والسعر وموعد التسليم.',
    descEn: 'About MAAT in Cairo: truth, balance, and order in verified materials and delivery windows.',
  });
}

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
