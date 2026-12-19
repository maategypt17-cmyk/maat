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
    path: '/contact',
    titleAr: 'تواصلي معنا | ماعت',
    titleEn: 'Contact Us | MAAT',
    descAr: 'قنوات التواصل الرسمية لدار ماعت في القاهرة: البريد الإلكتروني، الهاتف، واتساب وساعات العمل.',
    descEn: 'Official contact channels for MAAT in Cairo: email, phone, WhatsApp, and working hours.',
  });
}

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
