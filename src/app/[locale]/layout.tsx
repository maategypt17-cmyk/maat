import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { StoreProvider } from '@/components/StoreProvider';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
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
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.APP_URL ||
    'http://localhost:3000';

  const isAr = locale === 'ar';
  const title = isAr ? 'ماعت | MAAT' : 'MAAT | ماعت';
  const description = isAr
    ? 'دار مختارة للقطع الفاخرة في مصر بمواصفات صريحة ومواعيد وصول دقيقة.'
    : 'Calm, exact luxury storefront for curated objects in Egypt — demand-first, bilingual Arabic and English.';

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      locale: isAr ? 'ar_EG' : 'en_US',
    },
    alternates: {
      canonical: `/${locale}`,
      languages: {
        'ar-EG': '/ar',
        en: '/en',
        'x-default': '/ar',
      },
    },
  };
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

  const messages = await getMessages();
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={dir}>
      <body className="min-h-screen flex flex-col bg-[#F6F2EA] text-[#171614] selection:bg-[#785A32]/15">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ErrorBoundary>
            <StoreProvider locale={locale as Locale}>
              <SiteHeader locale={locale as Locale} />
              <main className="flex-1 w-full">{children}</main>
              <SiteFooter locale={locale as Locale} />
            </StoreProvider>
          </ErrorBoundary>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
