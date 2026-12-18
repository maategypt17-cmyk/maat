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
import { SIX_DEPARTMENTS_CATALOG } from '@/lib/departments-catalog';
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
  const fashionMatch = SIX_DEPARTMENTS_CATALOG.find(
    (p) => p.slug === decodedSlug,
  );
  const product = fashionMatch ?? (await getServerLiveProductBySlug(decodedSlug));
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

  const fashionMatch = SIX_DEPARTMENTS_CATALOG.find(
    (p) => p.slug === decodedSlug,
  );
  const [serverProduct, allLive] = await Promise.all([
    fashionMatch ? Promise.resolve(fashionMatch) : getServerLiveProductBySlug(decodedSlug),
    listServerLiveProducts(),
  ]);
  const product = fashionMatch ?? serverProduct;
  const pool = fashionMatch ? SIX_DEPARTMENTS_CATALOG : allLive;

  const related = product
    ? [
        ...pool.filter(
          (p) => p.id !== product.id && p.category === product.category,
        ),
        ...pool.filter(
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
