import type { Metadata } from 'next';
import type { Locale } from '@/types/maat';

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.APP_URL ||
    'https://maat-syb5.onrender.com';
  return raw.replace(/\/+$/, '');
}

export function buildLocaleMetadata(params: {
  locale: Locale;
  path: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  image?: string;
  noIndex?: boolean;
}): Metadata {
  const { locale, path, titleAr, titleEn, descAr, descEn, image, noIndex } = params;
  const isAr = locale === 'ar';
  const title = isAr ? titleAr : titleEn;
  const description = isAr ? descAr : descEn;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const suffix = cleanPath === '/' ? '' : cleanPath;
  const siteUrl = getSiteUrl();
  const ogImageUrl = image
    ? image.startsWith('http')
      ? image
      : `${siteUrl}${image.startsWith('/') ? image : `/${image}`}`
    : `${siteUrl}/api/og?title=${encodeURIComponent(title)}&subtitle=${encodeURIComponent(description.slice(0, 90))}`;

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
    openGraph: {
      title,
      description,
      type: 'website',
      url: `${siteUrl}/${locale}${suffix}`,
      locale: isAr ? 'ar_EG' : 'en_US',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImageUrl],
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
