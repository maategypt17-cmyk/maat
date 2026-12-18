import type { Metadata } from 'next';
import { HomeClient } from '@/components/HomeClient';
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
    path: '/',
    titleAr: 'ماعت | أزياء وجمال المرأة العصرية في القاهرة',
    titleEn: 'MAAT | Women\'s Fashion & Beauty — Cairo',
    descAr:
      'دار متخصصة في العبايات واللانجيري والعناية بالبشرة والمكياج والإكسسوارات والشنط مع توصيل محسوب ومواعيد واضحة.',
    descEn:
      'Refined women\'s fashion and beauty house in Cairo — abayas, lingerie, skincare, makeup, accessories, and bags.',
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
  const fashionItems = SIX_DEPARTMENTS_CATALOG.slice(0, 6);

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: fashionItems.map((p, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${siteUrl}/${validLocale}/collection/${encodeURIComponent(p.slug)}`,
      name: p.title[validLocale],
    })),
  };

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
