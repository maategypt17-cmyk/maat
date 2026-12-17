import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/ar', '/en'],
        disallow: [
          '/admin',
          '/api/',
          '/ar/account',
          '/en/account',
          '/ar/bag',
          '/en/bag',
          '/ar/checkout',
          '/en/checkout',
          '/ar/confirmation',
          '/en/confirmation',
          '/ar/order',
          '/en/order',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
