import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { StoreProvider } from '@/components/StoreProvider';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { buildLocaleMetadata, getLocalizedPath, getSiteUrl } from '@/lib/seo';
import { getServerStoreSettings } from '@/lib/server-catalog';
import type { Locale } from '@/types/maat';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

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
    titleAr: 'ماعت | MAAT — أزياء وجمال المرأة العصرية في القاهرة',
    titleEn: 'MAAT | ماعت — Women\'s Fashion & Beauty in Cairo',
    descAr:
      'دار متخصصة في أزياء وجمال المرأة في مصر: عبايات، لانجيري، عناية بالبشرة، مكياج، إكسسوارات وشنط.',
    descEn:
      'Women\'s fashion and beauty storefront in Cairo featuring abayas, lingerie, skincare, makeup, accessories, and bags.',
  });
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) {
    notFound();
  }

  const [messages, settings] = await Promise.all([
    getMessages(),
    getServerStoreSettings(),
  ]);
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const siteUrl = getSiteUrl();

  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'MAAT | ماعت',
    url: siteUrl,
    logo: `${siteUrl}/pwa-512x512.png`,
    ...(settings.supportEmail ? { email: settings.supportEmail } : {}),
    ...(settings.phone ? { telephone: settings.phone } : {}),
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Cairo',
      addressCountry: 'EG',
    },
  };

  const websiteUrl = `${siteUrl}${getLocalizedPath(locale as Locale, '/')}`;
  const searchBase = `${siteUrl}${getLocalizedPath(locale as Locale, '/collection')}`;

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'MAAT | ماعت',
    url: websiteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${searchBase}?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <body
        className="min-h-screen flex flex-col bg-ivory text-ink selection:bg-green/15"
        suppressHydrationWarning
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <NextIntlClientProvider
          locale={locale}
          messages={messages}
          timeZone="Africa/Cairo"
        >
          <ErrorBoundary>
            <StoreProvider
              locale={locale as Locale}
              initialSettings={settings}
            >
              <SiteHeader locale={locale as Locale} />
              <main id="main-content" className="flex-1 w-full">
                {children}
              </main>
              <SiteFooter locale={locale as Locale} />
            </StoreProvider>
          </ErrorBoundary>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
