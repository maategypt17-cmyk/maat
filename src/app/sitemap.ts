import type { MetadataRoute } from 'next';
import { getLocalizedPath, getSiteUrl } from '@/lib/seo';
import { listServerLiveProducts } from '@/lib/server-catalog';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const now = new Date();
  const staticRoutes = [
    '/',
    '/collection',
    '/demand',
    '/tracking',
    '/returns',
    '/about',
    '/policies',
    '/faq',
    '/size-guide',
  ];

  const entries: MetadataRoute.Sitemap = [];
  for (const locale of ['ar', 'en'] as const) {
    for (const r of staticRoutes) {
      const arUrl = `${baseUrl}${getLocalizedPath('ar', r)}`;
      const enUrl = `${baseUrl}${getLocalizedPath('en', r)}`;
      entries.push({
        url: locale === 'ar' ? arUrl : enUrl,
        lastModified: now,
        changeFrequency: r === '/' || r === '/collection' ? 'daily' : 'monthly',
        priority: r === '/' ? 1.0 : r === '/collection' ? 0.9 : 0.7,
        alternates: {
          languages: {
            ar: arUrl,
            'ar-EG': arUrl,
            en: enUrl,
            'x-default': arUrl,
          },
        },
      });
    }
  }

  const liveProducts = await listServerLiveProducts();
  for (const product of liveProducts) {
    const lastModified = product.updatedAt
      ? new Date(product.updatedAt)
      : now;
    const validDate = Number.isNaN(lastModified.getTime()) ? now : lastModified;
    const pRoute = `/collection/${encodeURIComponent(product.slug)}`;
    const arUrl = `${baseUrl}${getLocalizedPath('ar', pRoute)}`;
    const enUrl = `${baseUrl}${getLocalizedPath('en', pRoute)}`;
    for (const locale of ['ar', 'en'] as const) {
      entries.push({
        url: locale === 'ar' ? arUrl : enUrl,
        lastModified: validDate,
        changeFrequency: 'daily',
        priority: 0.85,
        alternates: {
          languages: {
            ar: arUrl,
            'ar-EG': arUrl,
            en: enUrl,
            'x-default': arUrl,
          },
        },
      });
    }
  }

  return entries;
}
