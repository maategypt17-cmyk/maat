import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  FIRST_EDITION_PRODUCTS,
  mergeWithFirstEdition,
  resolveFirstEditionBySlug,
} from '@/lib/first-edition';
import { buildLocaleMetadata, getLocalizedPath } from '@/lib/seo';

describe('First Edition Catalog & Bilingual Root SEO', () => {
  it('defines 6 live First Edition objects with 5 local images on disk each', () => {
    expect(FIRST_EDITION_PRODUCTS).toHaveLength(6);
    const ranks = FIRST_EDITION_PRODUCTS.map((p) => p.featuredRank);
    expect(ranks).toEqual([1, 2, 3, 4, 5, 6]);

    for (const item of FIRST_EDITION_PRODUCTS) {
      expect(item.status).toBe('live');
      expect(item.title.ar.trim().length).toBeGreaterThan(2);
      expect(item.title.en.trim().length).toBeGreaterThan(2);
      expect(item.material?.ar.trim().length).toBeGreaterThan(4);
      expect(item.material?.en.trim().length).toBeGreaterThan(4);
      expect(item.dimensions?.ar).toContain('سم');
      expect(item.dimensions?.en).toContain('cm');
      expect(item.room?.ar.trim().length).toBeGreaterThan(2);
      expect(item.room?.en.trim().length).toBeGreaterThan(2);
      expect(item.priceEgp).toBeGreaterThan(1000);
      expect(item.variants).toHaveLength(3);
      expect(item.variants.every((v) => v.stock > 0)).toBe(true);
      expect(item.images.length).toBeGreaterThanOrEqual(4);
      expect(item.images.length).toBeLessThanOrEqual(6);

      for (const imgPath of item.images) {
        const diskPath = path.join(process.cwd(), 'public', imgPath.replace(/^\//, ''));
        expect(fs.existsSync(diskPath)).toBe(true);
      }
    }
  });

  it('enriches existing Firestore live objects without injecting unseeded static products', () => {
    const vessel = resolveFirstEditionBySlug('siwa-limestone-vessel');
    expect(vessel).not.toBeNull();
    expect(vessel?.title.en).toBe('Siwa Limestone Vessel');
    expect(vessel?.seedSource).toBe('first-edition');

    expect(mergeWithFirstEdition([])).toEqual([]);

    const merged = mergeWithFirstEdition([
      {
        ...vessel!,
        priceEgp: 3900,
        room: undefined,
        materialGroup: undefined,
      },
    ]);
    expect(merged).toHaveLength(1);
    const updated = merged.find((p) => p.slug === 'siwa-limestone-vessel');
    expect(updated?.priceEgp).toBe(3900);
    expect(updated?.room?.ar).toBe('غرفة المعيشة');
    expect(updated?.materialGroup).toBe('Limestone');
  });

  it('serves Arabic default at / and English at /en with bidirectional hreflang tags', () => {
    expect(getLocalizedPath('ar', '/')).toBe('/');
    expect(getLocalizedPath('en', '/')).toBe('/en');
    expect(getLocalizedPath('ar', '/collection')).toBe('/collection');
    expect(getLocalizedPath('en', '/collection')).toBe('/en/collection');

    const arMeta = buildLocaleMetadata({
      locale: 'ar',
      path: '/collection',
      titleAr: 'المجموعة',
      titleEn: 'Collection',
      descAr: 'وصف المجموعة',
      descEn: 'Collection description',
    });
    expect(arMeta.alternates?.canonical).toMatch(/\/collection$/);
    expect(arMeta.alternates?.languages?.ar).toMatch(/\/collection$/);
    expect(arMeta.alternates?.languages?.en).toMatch(/\/en\/collection$/);
    expect(arMeta.alternates?.languages?.['x-default']).toMatch(/\/collection$/);

    const enRootMeta = buildLocaleMetadata({
      locale: 'en',
      path: '/',
      titleAr: 'ماعت',
      titleEn: 'MAAT',
      descAr: 'وصف الدار',
      descEn: 'House catalog',
    });
    expect(enRootMeta.alternates?.canonical).toMatch(/\/en$/);
    expect(enRootMeta.alternates?.languages?.ar).toBe('/');
    expect(enRootMeta.alternates?.languages?.en).toBe('/en');
  });
});
