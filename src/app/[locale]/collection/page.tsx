import type { Metadata } from 'next';
import { CollectionClient } from '@/components/CollectionClient';
import { listServerLiveProducts } from '@/lib/server-catalog';
import { SIX_DEPARTMENTS_CATALOG } from '@/lib/departments-catalog';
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
    titleAr: 'المجموعة والأقسام | ماعت — أزياء وجمال المرأة',
    titleEn: 'Collection | MAAT — Women\'s Fashion & Beauty',
    descAr:
      'تصفحي الأقسام الستة: عبايات، لانجيري، عناية بالبشرة، مكياج، إكسسوارات وشنط مع تفاصيل الخامة والمقاس وموعد الوصول.',
    descEn:
      'Browse six curated departments: abayas, lingerie, skincare, makeup, accessories, and bags.',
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

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: SIX_DEPARTMENTS_CATALOG.map((p, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${siteUrl}/${validLocale}/collection/${encodeURIComponent(p.slug)}`,
      name: p.title[validLocale],
    })),
  };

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
