import type { Metadata } from 'next';
import { buildLocaleMetadata, getLocalizedPath, getSiteUrl } from '@/lib/seo';
import { DESTINATION_SHIPPING_EGP } from '@/lib/delivery';
import type { Locale, Product } from '@/types/maat';

export function buildProductMetadata(
  product: Product | null,
  locale: Locale,
  slug: string,
): Metadata {
  if (!product) {
    return buildLocaleMetadata({
      locale,
      path: `/collection/${encodeURIComponent(slug)}`,
      titleAr: 'القطعة غير موجودة | ماعت',
      titleEn: 'Object not found | MAAT',
      descAr: 'تعذر العثور على هذه القطعة في الكتالوج المنشور.',
      descEn: 'This object could not be located in the published catalogue.',
      noIndex: true,
    });
  }

  const titleAr = product.seo?.title?.ar || `${product.title.ar} | ماعت`;
  const titleEn = product.seo?.title?.en || `${product.title.en} | MAAT`;
  const descAr =
    product.seo?.description?.ar || product.description.ar.slice(0, 160);
  const descEn =
    product.seo?.description?.en || product.description.en.slice(0, 160);

  return buildLocaleMetadata({
    locale,
    path: `/collection/${encodeURIComponent(product.slug)}`,
    titleAr,
    titleEn,
    descAr,
    descEn,
    image: product.images[0],
  });
}

export function buildProductStructuredData(product: Product, locale: Locale) {
  const siteUrl = getSiteUrl();
  const isAr = locale === 'ar';
  const totalStock =
    product.variants.length > 0
      ? product.variants.reduce((acc, v) => acc + Math.max(0, v.stock), 0)
      : 10;
  const productUrl = `${siteUrl}${getLocalizedPath(
    locale,
    `/collection/${encodeURIComponent(product.slug)}`,
  )}`;

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title[locale],
    description: product.description[locale],
    image: product.images.map((img) =>
      img.startsWith('http') ? img : `${siteUrl}${img}`,
    ),
    sku: product.variants[0]?.sku || product.slug,
    category: product.category,
    brand: {
      '@type': 'Brand',
      name: 'MAAT | ماعت',
    },
    ...(product.material?.[locale] ? { material: product.material[locale] } : {}),
    ...(product.weightGrams
      ? {
          weight: {
            '@type': 'QuantitativeValue',
            value: product.weightGrams,
            unitCode: 'GRM',
          },
        }
      : {}),
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'EGP',
      price: product.priceEgp,
      availability:
        totalStock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: DESTINATION_SHIPPING_EGP.EG_CAIRO,
          currency: 'EGP',
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'EG',
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 1,
            maxValue: 2,
            unitCode: 'DAY',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: product.deliveryMinDays,
            maxValue: product.deliveryMaxDays,
            unitCode: 'DAY',
          },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'EG',
        returnPolicyCategory:
          'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 14,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: 'https://schema.org/ReturnShippingFeesByCustomer',
      },
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: isAr ? 'الرئيسية' : 'Home',
        item: `${siteUrl}${getLocalizedPath(locale, '/')}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: isAr ? 'المجموعة' : 'Collection',
        item: `${siteUrl}${getLocalizedPath(locale, '/collection')}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.title[locale],
        item: productUrl,
      },
    ],
  };

  return { productJsonLd, breadcrumbJsonLd };
}
