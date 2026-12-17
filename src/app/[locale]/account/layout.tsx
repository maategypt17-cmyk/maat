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
    path: '/account',
    titleAr: 'حسابي | ماعت',
    titleEn: 'My Account | MAAT',
    descAr: 'إدارة بيانات التواصل وعناوين التوصيل وسجل الطلبات.',
    descEn: 'Manage your contact details, saved delivery addresses, and order history.',
    noIndex: true,
  });
}

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
