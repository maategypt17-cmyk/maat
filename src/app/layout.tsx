import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#0E3B2E',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'MAAT (ماعت) — Women\'s Fashion & Beauty',
  description:
    'Refined women\'s fashion and beauty house in Cairo — abayas, lingerie, skincare, makeup, accessories, and bags.',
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
    title: 'MAAT (ماعت) — Women\'s Fashion & Beauty',
    description:
      'Refined women\'s fashion and beauty house in Cairo — abayas, lingerie, skincare, makeup, accessories, and bags.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MAAT (ماعت) — Women\'s Fashion & Beauty',
    description:
      'Refined women\'s fashion and beauty house in Cairo — abayas, lingerie, skincare, makeup, accessories, and bags.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
