import type { Metadata } from 'next';
import type { Locale } from '@/types/maat';

export function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.APP_URL ||
    'http://localhost:3000'
  );
}

export function buildLocaleMetadata(params: {
  locale: Locale;
  path: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  image?: string;
}): Metadata {
  const { locale, path, titleAr, titleEn, descAr, descEn, image } = params;
  const isAr = locale === 'ar';
  const title = isAr ? titleAr : titleEn;
  const description = isAr ? descAr : descEn;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const suffix = cleanPath === '/' ? '' : cleanPath;

  return {
    metadataBase: new URL(getSiteUrl()),
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      locale: isAr ? 'ar_EG' : 'en_US',
      ...(image ? { images: [image] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
    alternates: {
      canonical: `/${locale}${suffix}`,
      languages: {
        'ar-EG': `/ar${suffix}`,
        en: `/en${suffix}`,
        'x-default': `/ar${suffix}`,
      },
    },
  };
}
