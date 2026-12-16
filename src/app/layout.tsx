import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MAAT (ماعت)',
  description:
    'Calm, exact luxury storefront for curated objects in Egypt — demand-first, bilingual Arabic and English.',
  openGraph: {
    title: 'MAAT (ماعت)',
    description:
      'Calm, exact luxury storefront for curated objects in Egypt — demand-first, bilingual Arabic and English.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
