import { test, expect } from '@playwright/test';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000';

test.describe('MAAT Storefront E2E', () => {
  test('Arabic home is RTL with hreflang alternates and zero overflow at 320px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(`${BASE}/ar`, { waitUntil: 'networkidle' });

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

    const arHreflang = await page
      .locator('link[rel="alternate"][hreflang="ar-EG"]')
      .getAttribute('href');
    const enHreflang = await page
      .locator('link[rel="alternate"][hreflang="en"]')
      .getAttribute('href');
    const xDefault = await page
      .locator('link[rel="alternate"][hreflang="x-default"]')
      .getAttribute('href');
    expect(arHreflang).toContain('/ar');
    expect(enHreflang).toContain('/en');
    expect(xDefault).toContain('/ar');
  });

  test('390px first screen renders 56px header and honest empty state with zero console errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/ar`, { waitUntil: 'networkidle' });

    const headerHeight = await page
      .locator('header')
      .evaluate((el) => el.getBoundingClientRect().height);
    expect(headerHeight).toBeLessThanOrEqual(58);

    await expect(page.locator('h1')).toContainText('الدار هادئة الآن');
    await page.screenshot({ path: 'screenshots/home_390px.png' });
    expect(errors).toEqual([]);
  });

  test('English home is LTR and renders currency switcher', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE}/en`, { waitUntil: 'networkidle' });

    const dir = await page.locator('html').getAttribute('dir');
    expect(dir).toBe('ltr');
    await expect(page.locator('select')).toBeVisible();
  });

  test('All storefront navigation routes render without errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const routes = [
      '/ar/collection',
      '/ar/demand',
      '/ar/tracking',
      '/ar/bag',
      '/ar/checkout',
      '/ar/returns',
      '/ar/about',
      '/ar/policies',
      '/admin',
    ];
    for (const r of routes) {
      await page.goto(`${BASE}${r}`, { waitUntil: 'domcontentloaded' });
      const statusText = await page.locator('body').innerText();
      expect(statusText.length).toBeGreaterThan(10);
    }
    expect(errors).toEqual([]);
  });
});
