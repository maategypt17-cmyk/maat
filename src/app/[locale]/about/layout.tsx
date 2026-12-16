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
    path: '/about',
    titleAr: 'عن ماعت | MAAT',
    titleEn: 'About | MAAT · ماعت',
    descAr: 'تستمد الدار اسمها من مفهوم ماعت المصري القديم: الصدق والاتزان والنظام.',
    descEn: 'Named after the ancient Egyptian principle of truth, balance, and order.',
  });
}

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
