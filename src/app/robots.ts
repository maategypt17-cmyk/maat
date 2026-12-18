import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/en'],
        disallow: [
          '/admin',
          '/api/',
          '/account',
          '/en/account',
          '/bag',
          '/en/bag',
          '/checkout',
          '/en/checkout',
          '/confirmation',
          '/en/confirmation',
          '/order',
          '/en/order',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
