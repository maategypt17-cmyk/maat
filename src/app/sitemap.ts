import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/seo';
import { listServerLiveProducts } from '@/lib/server-catalog';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const now = new Date();
  const staticRoutes = [
    '',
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
      entries.push({
        url: `${baseUrl}/${locale}${r}`,
        lastModified: now,
        changeFrequency: r === '' || r === '/collection' ? 'daily' : 'monthly',
        priority: r === '' ? 1.0 : r === '/collection' ? 0.9 : 0.7,
        alternates: {
          languages: {
            'ar-EG': `${baseUrl}/ar${r}`,
            en: `${baseUrl}/en${r}`,
            'x-default': `${baseUrl}/ar${r}`,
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
    for (const locale of ['ar', 'en'] as const) {
      entries.push({
        url: `${baseUrl}/${locale}/collection/${encodeURIComponent(product.slug)}`,
        lastModified: validDate,
        changeFrequency: 'daily',
        priority: 0.85,
        alternates: {
          languages: {
            'ar-EG': `${baseUrl}/ar/collection/${encodeURIComponent(product.slug)}`,
            en: `${baseUrl}/en/collection/${encodeURIComponent(product.slug)}`,
            'x-default': `${baseUrl}/ar/collection/${encodeURIComponent(product.slug)}`,
          },
        },
      });
    }
  }

  return entries;
}
