import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'MAAT · ماعت',
    short_name: 'MAAT',
    description:
      'Calm, exact luxury storefront for curated objects in Egypt — demand-first, bilingual Arabic and English.',
    start_url: '/ar',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F6F2EA',
    theme_color: '#171614',
    lang: 'ar',
    dir: 'rtl',
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
