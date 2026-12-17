import type { Metadata } from 'next';
import { HomeClient } from '@/components/HomeClient';
import { listServerLiveProducts } from '@/lib/server-catalog';
import { buildLocaleMetadata, getSiteUrl } from '@/lib/seo';
import type { Locale } from '@/types/maat';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const validLocale: Locale = locale === 'en' ? 'en' : 'ar';

  return buildLocaleMetadata({
    locale: validLocale,
    path: '/',
    titleAr: 'ماعت | دار مقتنيات معمارية ومنزلية مختارة في القاهرة',
    titleEn: 'MAAT | Curated Objects for Living — Cairo',
    descAr:
      'قطع مختارة بمواصفات خامة واضحة، تسعير بالجنيه المصري، وموعد وصول محسوب إلى وجهتك.',
    descEn:
      'Curated architectural and home objects from Cairo with verified materials and working-day delivery dates.',
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const validLocale: Locale = locale === 'en' ? 'en' : 'ar';
  const products = await listServerLiveProducts();
  const siteUrl = getSiteUrl();

  const itemListJsonLd =
    products.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          itemListElement: products.slice(0, 6).map((p, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: `${siteUrl}/${validLocale}/collection/${encodeURIComponent(p.slug)}`,
            name: p.title[validLocale],
          })),
        }
      : null;

  return (
    <>
      {itemListJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
        />
      )}
      <HomeClient initialProducts={products} />
    </>
  );
}
