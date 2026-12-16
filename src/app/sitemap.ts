import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.APP_URL ||
    'http://localhost:3000';
  const now = new Date();
  const routes = [
    '',
    '/collection',
    '/demand',
    '/tracking',
    '/returns',
    '/about',
    '/policies',
  ];

  const entries: MetadataRoute.Sitemap = [];
  for (const locale of ['ar', 'en']) {
    for (const r of routes) {
      entries.push({
        url: `${baseUrl}/${locale}${r}`,
        lastModified: now,
        changeFrequency: r === '' || r === '/collection' ? 'daily' : 'monthly',
        priority: r === '' ? 1.0 : r === '/collection' ? 0.9 : 0.7,
      });
    }
  }
  return entries;
}
