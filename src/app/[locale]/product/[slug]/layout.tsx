import type { Metadata } from 'next';
import { buildLocaleMetadata } from '@/lib/seo';
import type { Locale } from '@/types/maat';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const decoded = decodeURIComponent(slug);
  return buildLocaleMetadata({
    locale: (locale === 'en' ? 'en' : 'ar') as Locale,
    path: `/product/${slug}`,
    titleAr: `${decoded} | ماعت · MAAT`,
    titleEn: `${decoded} | MAAT · ماعت`,
    descAr: 'مواصفات القطعة الكاملة، المقاسات، وموعد الوصول المحسوب بتوقيت القاهرة.',
    descEn: 'Full object specifications, sizing, and Cairo working-day arrival estimate.',
  });
}

export default function ProductLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
