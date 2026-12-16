import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#171614',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'MAAT (ماعت) — Curated Objects',
  description:
    'Calm, exact luxury storefront for curated objects in Egypt — demand-first, bilingual Arabic and English.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'MAAT',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'MAAT (ماعت) — Curated Objects',
    description:
      'Calm, exact luxury storefront for curated objects in Egypt — demand-first, bilingual Arabic and English.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MAAT (ماعت) — Curated Objects',
    description:
      'Calm, exact luxury storefront for curated objects in Egypt — demand-first, bilingual Arabic and English.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
