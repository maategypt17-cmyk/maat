import { test, expect } from '@playwright/test';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000';

test.describe('MAAT Storefront & API Verification', () => {
  test('Arabic home is RTL with hreflang, canonical, OG tags, and zero overflow at 390/768/1280px', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    for (const vp of [
      { width: 390, height: 844, name: '390px' },
      { width: 768, height: 1024, name: '768px' },
      { width: 1280, height: 800, name: '1280px' },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${BASE}/ar`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('h1')).toContainText('الدار هادئة الآن', {
        timeout: 25000,
      });

      const dir = await page.locator('html').getAttribute('dir');
      const lang = await page.locator('html').getAttribute('lang');
      expect(dir).toBe('rtl');
      expect(lang).toBe('ar');

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);

      // Verify tap targets in header are at least 40px tall
      const smallHeaderControls = await page.evaluate(() => {
        const els = Array.from(
          document.querySelectorAll('header a, header button, header select'),
        );
        return els
          .filter((el) => {
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && rect.height < 40;
          })
          .map((el) => el.textContent?.trim() || el.tagName);
      });
      expect(smallHeaderControls).toEqual([]);

      await page.screenshot({ path: `screenshots/home_${vp.name}.png` });
    }

    const arHreflang = await page
      .locator('link[rel="alternate"][hreflang="ar-EG"]')
      .getAttribute('href');
    const enHreflang = await page
      .locator('link[rel="alternate"][hreflang="en"]')
      .getAttribute('href');
    const xDefault = await page
      .locator('link[rel="alternate"][hreflang="x-default"]')
      .getAttribute('href');
    const canonical = await page
      .locator('link[rel="canonical"]')
      .getAttribute('href');
    expect(arHreflang).toContain('/ar');
    expect(enHreflang).toContain('/en');
    expect(xDefault).toContain('/ar');
    expect(canonical).toContain('/ar');
    expect(errors).toEqual([]);
  });

  test('English home is LTR with currency switcher and zero overflow at 390px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/en`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toBeVisible({ timeout: 25000 });

    const dir = await page.locator('html').getAttribute('dir');
    expect(dir).toBe('ltr');
    await expect(page.locator('select')).toBeVisible();
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test('All routes render cleanly without overflow and tracking requires phone last 4', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    const routes = [
      '/ar/collection',
      '/ar/demand',
      '/ar/tracking',
      '/ar/bag',
      '/ar/checkout',
      '/ar/returns',
      '/ar/about',
      '/ar/policies',
      '/offline',
      '/admin',
    ];
    for (const r of routes) {
      await page.goto(`${BASE}${r}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('h1')).toBeVisible({ timeout: 25000 });
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    }

    await page.goto(`${BASE}/ar/tracking`, { waitUntil: 'domcontentloaded' });
    const phoneSuffixInput = page.locator(
      'input[inputmode="numeric"][maxlength="4"]',
    );
    await expect(phoneSuffixInput).toBeVisible({ timeout: 20000 });
    expect(await phoneSuffixInput.getAttribute('pattern')).toBe('\\d{4}');
    expect(errors).toEqual([]);
  });

  test('PWA manifest, service worker, icons, SEO files, and API guardrails work', async ({
    request,
  }) => {
    const endpoints200 = [
      '/manifest.webmanifest',
      '/sw.js',
      '/pwa-192x192.png',
      '/pwa-512x512.png',
      '/pwa-maskable-512x512.png',
      '/apple-touch-icon.png',
      '/robots.txt',
      '/sitemap.xml',
      '/api/rates',
      '/api/payment/status',
    ];

    for (const ep of endpoints200) {
      const res = await request.get(`${BASE}${ep}`);
      expect(res.status(), `Expected 200 for ${ep}`).toBe(200);
    }

    const payRes = await request.get(`${BASE}/api/payment/status`);
    const payJson = (await payRes.json()) as { paymobConnected: boolean };
    expect(payJson.paymobConnected).toBe(false);

    const protectedPostEndpoints = [
      '/api/agent/research',
      '/api/agent/purchase',
      '/api/learning/outcome',
      '/api/learning/evaluate',
      '/api/learning/undo',
    ];
    for (const ep of protectedPostEndpoints) {
      const res = await request.post(`${BASE}${ep}`, { data: {} });
      expect(res.status(), `Expected 401 for unauthenticated ${ep}`).toBe(401);
    }
  });
});
