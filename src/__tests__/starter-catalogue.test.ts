import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { STARTER_CATALOGUE_DRAFTS } from '@/lib/starter-catalogue';

const EXPECTED_SLUGS_ORDER = [
  'hand-thrown-stoneware-vessel',
  'linen-table-runner',
  'brass-tray',
  'carved-alabaster-object',
  'hand-woven-basket',
  'scented-candle-stone-vessel',
  'leather-pouch',
  'set-of-two-linen-napkins',
  'ceramic-bowl',
  'woven-cushion-cover',
  'small-brass-mirror',
  'linen-throw',
];

describe('Starter Catalogue Drafts', () => {
  it('contains exactly 12 draft objects in featuredRank order 1..12', () => {
    expect(STARTER_CATALOGUE_DRAFTS).toHaveLength(12);
    expect(STARTER_CATALOGUE_DRAFTS.map((p) => p.slug)).toEqual(
      EXPECTED_SLUGS_ORDER,
    );
    STARTER_CATALOGUE_DRAFTS.forEach((product, idx) => {
      expect(product.featuredRank).toBe(idx + 1);
      expect(product.status).toBe('draft');
    });
    expect(
      STARTER_CATALOGUE_DRAFTS.filter((p) => p.status === 'live'),
    ).toHaveLength(0);
  });

  it('has complete bilingual copy, 3 variants, delivery 3..6 days, and sensible EGP pricing', () => {
    const napkins = STARTER_CATALOGUE_DRAFTS.find(
      (p) => p.slug === 'set-of-two-linen-napkins',
    );
    const alabaster = STARTER_CATALOGUE_DRAFTS.find(
      (p) => p.slug === 'carved-alabaster-object',
    );
    const mirror = STARTER_CATALOGUE_DRAFTS.find(
      (p) => p.slug === 'small-brass-mirror',
    );
    expect(napkins?.priceEgp).toBeLessThanOrEqual(1500);
    expect(alabaster?.priceEgp).toBeGreaterThanOrEqual(7000);
    expect(mirror?.priceEgp).toBeGreaterThanOrEqual(7000);

    for (const product of STARTER_CATALOGUE_DRAFTS) {
      expect(product.title.ar.trim().length).toBeGreaterThan(2);
      expect(product.title.en.trim().length).toBeGreaterThan(2);
      expect(product.description.ar.trim().length).toBeGreaterThan(5);
      expect(product.description.en.trim().length).toBeGreaterThan(5);
      expect(product.material?.ar.trim().length).toBeGreaterThan(2);
      expect(product.material?.en.trim().length).toBeGreaterThan(2);
      expect(product.dimensions?.ar.trim().length).toBeGreaterThan(2);
      expect(product.dimensions?.en.trim().length).toBeGreaterThan(2);
      expect(product.boxContents?.ar.trim().length).toBeGreaterThan(2);
      expect(product.boxContents?.en.trim().length).toBeGreaterThan(2);
      expect(product.priceEgp).toBeGreaterThanOrEqual(1200);
      expect(product.priceEgp).toBeLessThanOrEqual(9500);
      expect(product.deliveryMinDays).toBe(3);
      expect(product.deliveryMaxDays).toBe(6);
      expect(product.variants).toHaveLength(3);
      for (const variant of product.variants) {
        expect(variant.size.trim().length).toBeGreaterThan(0);
        expect(variant.color.trim().length).toBeGreaterThan(0);
        expect(variant.stock).toBeGreaterThan(0);
      }
    }
  });

  it('references local 4:5 house-palette SVGs in public/products/ with no external URLs', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    for (const product of STARTER_CATALOGUE_DRAFTS) {
      expect(product.images.length).toBeGreaterThan(0);
      for (const imgPath of product.images) {
        expect(imgPath.startsWith('/products/')).toBe(true);
        expect(imgPath.endsWith('.svg')).toBe(true);
        expect(imgPath.startsWith('http')).toBe(false);

        const diskPath = path.join(publicDir, imgPath.replace(/^\//, ''));
        expect(fs.existsSync(diskPath)).toBe(true);
        const svg = fs.readFileSync(diskPath, 'utf8');
        expect(svg).toContain('viewBox="0 0 800 1000"');
        expect(svg).toContain('#171614');
        expect(svg).toContain('#F6F2EA');
        expect(svg).toContain('#785A32');
        expect(svg).toContain('صورة مؤقتة');
        expect(svg).toContain('Image pending');
      }
    }
  });
});
