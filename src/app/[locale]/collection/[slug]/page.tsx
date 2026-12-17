import type { Metadata } from 'next';
import { ProductDetailClient } from '@/components/ProductDetailClient';
import {
  getServerLiveProductBySlug,
  listServerLiveProducts,
} from '@/lib/server-catalog';
import {
  buildProductMetadata,
  buildProductStructuredData,
} from '@/lib/product-seo';
import type { Locale } from '@/types/maat';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const validLocale: Locale = locale === 'en' ? 'en' : 'ar';
  const decodedSlug = decodeURIComponent(slug);
  const product = await getServerLiveProductBySlug(decodedSlug);
  return buildProductMetadata(product, validLocale, decodedSlug);
}

export default async function CollectionProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const validLocale: Locale = locale === 'en' ? 'en' : 'ar';
  const decodedSlug = decodeURIComponent(slug);

  const [product, allLive] = await Promise.all([
    getServerLiveProductBySlug(decodedSlug),
    listServerLiveProducts(),
  ]);

  const related = product
    ? [
        ...allLive.filter(
          (p) => p.id !== product.id && p.category === product.category,
        ),
        ...allLive.filter(
          (p) => p.id !== product.id && p.category !== product.category,
        ),
      ].slice(0, 4)
    : [];

  const structured = product
    ? buildProductStructuredData(product, validLocale)
    : null;

  return (
    <>
      {structured && (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(structured.productJsonLd),
            }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(structured.breadcrumbJsonLd),
            }}
          />
        </>
      )}
      <ProductDetailClient
        slug={slug}
        initialProduct={product}
        initialRelated={related}
      />
    </>
  );
}
