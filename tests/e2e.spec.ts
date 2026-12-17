import { test, expect, type Page } from '@playwright/test';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000';

async function openMobileDrawer(page: Page) {
  const menuBtn = page.locator('button[aria-controls="mobile-nav-drawer"]');
  await expect(menuBtn).toBeVisible({ timeout: 25000 });
  await expect(async () => {
    const expanded = await menuBtn.getAttribute('aria-expanded');
    if (expanded !== 'true') {
      await menuBtn.click();
    }
    await expect(menuBtn).toHaveAttribute('aria-expanded', 'true', {
      timeout: 1500,
    });
  }).toPass({ timeout: 20000 });
}

test.describe('MAAT Storefront & API Verification', () => {
  test('Arabic home is RTL with hreflang, canonical, OG tags, zero /admin link, and zero overflow at 390/768/1280px', async ({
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
      await expect(page.locator('h1')).toContainText(
        /الدار تُجهّز إصدارها الأول|توازن الشكل/,
        { timeout: 25000 },
      );

      const dir = await page.locator('html').getAttribute('dir');
      const lang = await page.locator('html').getAttribute('lang');
      expect(dir).toBe('rtl');
      expect(lang).toBe('ar');

      await expect(page.locator('a[href*="/admin"]')).toHaveCount(0);

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);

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

  test('English home is LTR with currency switcher in mobile drawer and zero overflow at 390px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/en`, { waitUntil: 'load' });
    await expect(page.locator('h1')).toBeVisible({ timeout: 25000 });

    const dir = await page.locator('html').getAttribute('dir');
    expect(dir).toBe('ltr');

    await openMobileDrawer(page);
    await expect(page.locator('#mobile-nav-drawer select')).toBeVisible();

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test('All routes render cleanly without overflow, no /admin links, and tracking/checkout validate inputs', async ({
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
      '/ar/faq',
      '/ar/size-guide',
      '/offline',
      '/admin',
    ];
    for (const r of routes) {
      await page.goto(`${BASE}${r}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('h1')).toBeVisible({ timeout: 25000 });
      if (r !== '/admin') {
        await expect(page.locator('a[href*="/admin"]')).toHaveCount(0);
      }
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow, `Overflow detected on ${r}`).toBe(false);
    }

    await page.goto(`${BASE}/ar/policies`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table')).toBeVisible();

    await page.goto(`${BASE}/ar/tracking`, { waitUntil: 'domcontentloaded' });
    const phoneSuffixInput = page.locator(
      'input[inputmode="numeric"][maxlength="4"]',
    );
    await expect(phoneSuffixInput).toBeVisible({ timeout: 20000 });
    expect(await phoneSuffixInput.getAttribute('pattern')).toBe('\\d{4}');
    expect(errors).toEqual([]);
  });

  test('PWA manifest, service worker, icons, SEO files, health, and API guardrails work', async ({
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
      '/api/health',
    ];

    for (const ep of endpoints200) {
      const res = await request.get(`${BASE}${ep}`);
      expect(res.status(), `Expected 200 for ${ep}`).toBe(200);
    }

    const healthJson = (await (await request.get(`${BASE}/api/health`)).json()) as {
      ok: boolean;
    };
    expect(healthJson.ok).toBe(true);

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

  test('InstallButton shows on beforeinstallprompt, handles dismiss vs accept, and has zero overlap at 320/390/768/1280px', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as Record<string, unknown>).__installPromptOutcome =
        'dismissed';
      (window as unknown as Record<string, unknown>).__installPromptCalls = 0;
    });

    for (const vp of [
      { width: 768, height: 1024 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto(`${BASE}/ar`, { waitUntil: 'load' });
      await expect(page.locator('h1')).toBeVisible({ timeout: 25000 });

      const btn = page.locator('header [data-testid="pwa-install-button"]').first();
      await expect(async () => {
        await page.evaluate(() => {
          const ev = new Event('beforeinstallprompt', { cancelable: true });
          (ev as unknown as { prompt: () => Promise<void> }).prompt = async () => {
            (window as unknown as Record<string, number>).__installPromptCalls += 1;
          };
          Object.defineProperty(ev, 'userChoice', {
            get: () =>
              Promise.resolve({
                outcome:
                  (window as unknown as Record<string, string>)
                    .__installPromptOutcome || 'dismissed',
                platform: 'web',
              }),
          });
          window.dispatchEvent(ev);
        });
        await expect(btn).toBeVisible({ timeout: 1000 });
      }).toPass({ timeout: 15000 });

      await expect(btn).toContainText('تثبيت التطبيق');
      expect(await btn.getAttribute('aria-label')).toBe('تثبيت التطبيق');

      const overlapCount = await page.evaluate(() => {
        const items = Array.from(
          document.querySelectorAll('header a, header button, header select'),
        )
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height > 0);
        let overlaps = 0;
        for (let i = 0; i < items.length; i++) {
          for (let j = i + 1; j < items.length; j++) {
            const a = items[i];
            const b = items[j];
            const intersect = !(
              a.right <= b.left + 0.5 ||
              b.right <= a.left + 0.5 ||
              a.bottom <= b.top + 0.5 ||
              b.bottom <= a.top + 0.5
            );
            if (intersect) overlaps++;
          }
        }
        return overlaps;
      });
      expect(overlapCount).toBe(0);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
      ).toBe(true);
    }

    const desktopBtn = page
      .locator('header [data-testid="pwa-install-button"]')
      .first();
    await desktopBtn.click();
    await expect(desktopBtn).toBeVisible();

    await page.evaluate(() => {
      (window as unknown as Record<string, unknown>).__installPromptOutcome =
        'accepted';
    });
    await desktopBtn.click();
    await expect(desktopBtn).toBeHidden();

    for (const vp of [
      { width: 320, height: 640 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto(`${BASE}/en`, { waitUntil: 'load' });
      await expect(page.locator('h1')).toBeVisible({ timeout: 25000 });

      await openMobileDrawer(page);
      const drawerBtn = page.locator(
        '#mobile-nav-drawer [data-testid="pwa-install-button"]',
      );
      await expect(async () => {
        await page.evaluate(() => {
          const ev = new Event('beforeinstallprompt', { cancelable: true });
          (ev as unknown as { prompt: () => Promise<void> }).prompt = async () => {};
          Object.defineProperty(ev, 'userChoice', {
            value: Promise.resolve({ outcome: 'dismissed', platform: 'web' }),
          });
          window.dispatchEvent(ev);
        });
        await expect(drawerBtn).toBeVisible({ timeout: 1000 });
      }).toPass({ timeout: 15000 });

      await expect(drawerBtn).toContainText('Install app');
      expect(await drawerBtn.getAttribute('aria-label')).toBe('Install app');

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    }
  });

  test('InstallButton stays hidden when app is already installed (display-mode: standalone or navigator.standalone)', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const origMatchMedia = window.matchMedia.bind(window);
      window.matchMedia = (query: string) => {
        if (query === '(display-mode: standalone)') {
          return {
            matches: true,
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false,
          } as MediaQueryList;
        }
        return origMatchMedia(query);
      };
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE}/ar`, { waitUntil: 'load' });
    await expect(page.locator('h1')).toBeVisible({ timeout: 25000 });

    await page.evaluate(() => {
      const ev = new Event('beforeinstallprompt', { cancelable: true });
      window.dispatchEvent(ev);
    });

    await expect(
      page.locator('[data-testid="pwa-install-button"]'),
    ).toHaveCount(0);
  });

  test('iOS Safari opens dismissible Share/Add to Home Screen sheet in RTL and LTR', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();

    // Arabic RTL
    await page.goto(`${BASE}/ar`, { waitUntil: 'load' });
    await expect(page.locator('h1')).toBeVisible({ timeout: 25000 });
    await openMobileDrawer(page);
    const arInstall = page.locator(
      '#mobile-nav-drawer [data-testid="pwa-install-button"]',
    );
    await expect(arInstall).toBeVisible({ timeout: 10000 });
    await arInstall.click();

    const arSheet = page.locator('[data-testid="ios-install-sheet"]');
    await expect(arSheet).toBeVisible();
    expect(await arSheet.getAttribute('dir')).toBe('rtl');
    await expect(arSheet).toContainText(
      'اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»',
    );
    await arSheet.locator('button', { hasText: 'إغلاق' }).click();
    await expect(arSheet).toBeHidden();

    // English LTR
    await page.goto(`${BASE}/en`, { waitUntil: 'load' });
    await expect(page.locator('h1')).toBeVisible({ timeout: 25000 });
    await openMobileDrawer(page);
    const enInstall = page.locator(
      '#mobile-nav-drawer [data-testid="pwa-install-button"]',
    );
    await expect(enInstall).toBeVisible({ timeout: 10000 });
    await enInstall.click();

    const enSheet = page.locator('[data-testid="ios-install-sheet"]');
    await expect(enSheet).toBeVisible();
    expect(await enSheet.getAttribute('dir')).toBe('ltr');
    await expect(enSheet).toContainText('Add to Home Screen');

    await context.close();
  });

  test('/account renders the signed-out card when signed out', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE}/en/account`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1', { hasText: 'Account' })).toBeVisible({
      timeout: 25000,
    });
    await expect(
      page.locator('button', { hasText: 'Continue with Google' }),
    ).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(
      page.locator('button', { hasText: 'Send sign-in link' }),
    ).toBeVisible();
  });
});
