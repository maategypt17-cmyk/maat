import type { Metadata } from 'next';
import { CollectionClient } from '@/components/CollectionClient';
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
    path: '/collection',
    titleAr: 'المجموعة | ماعت — قطع مختارة بموعد وصول محدد',
    titleEn: 'Collection | MAAT — Curated Objects',
    descAr:
      'قطع مختارة تُنشر بعد التحقق من خامتها وموعد وصولها إلى وجهتك.',
    descEn:
      'Selected objects published once their material and arrival window to your destination are verified.',
  });
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const validLocale: Locale = locale === 'en' ? 'en' : 'ar';
  const products = await listServerLiveProducts();
  const siteUrl = getSiteUrl();

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: validLocale === 'ar' ? 'الرئيسية' : 'Home',
        item: `${siteUrl}/${validLocale}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: validLocale === 'ar' ? 'المجموعة' : 'Collection',
        item: `${siteUrl}/${validLocale}/collection`,
      },
    ],
  };

  const itemListJsonLd =
    products.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          itemListElement: products.map((p, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: `${siteUrl}/${validLocale}/collection/${encodeURIComponent(p.slug)}`,
            name: p.title[validLocale],
          })),
        }
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {itemListJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
        />
      )}
      <CollectionClient initialProducts={products} />
    </>
  );
}
