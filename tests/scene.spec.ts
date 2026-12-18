import { test, expect, type Page } from '@playwright/test';

const canvasCount = (page: Page) => page.evaluate(() =>
  [...document.querySelectorAll('canvas')].filter(c => c.getBoundingClientRect().width > 0 && getComputedStyle(c).display !== 'none').length
);

test.describe('professional homepage contract', () => {
  test('home uses HTML evidence instead of a WebGL presentation', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.professional-home')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('I design and ship software systems that survive real-world constraints.');
    expect(await canvasCount(page)).toBe(0);
    await expect(page.locator('.professional-project')).toHaveCount(3);
    await expect(page.locator('.professional-proof-box')).toHaveCount(3);
  });

  test('selected projects remain actionable without JavaScript animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Open case study', exact: true })).toHaveCount(3);
    await page.getByRole('link', { name: 'Open case study', exact: true }).first().click();
    await expect(page).toHaveURL(/\/systems\/placaclara$/);
  });

  test('language switch preserves the professional hierarchy', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Español' }).click();
    await expect(page).toHaveURL(/\/es$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Diseño y llevo a producción sistemas que resisten restricciones del mundo real.');
    await expect(page.locator('.professional-project')).toHaveCount(3);
    expect(await canvasCount(page)).toBe(0);
  });

  for (const [width, height] of [[320, 844], [375, 844], [768, 900], [1024, 900], [1440, 900]] as const) {
    test(`home remains compact and usable at ${width}px`, async ({ page }, info) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      await expect(page.getByRole('link', { name: 'See selected work', exact: true })).toBeVisible();
      await expect(page.locator('.professional-project')).toHaveCount(3);
      await page.screenshot({ path: info.outputPath(`professional-home-${width}.png`), fullPage: true });
    });
  }
});

test('mobile lab performance remains within web-vitals safety bounds', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(() => {
    const samples = { lcp: 0, cls: 0, longTasks: [] as number[] };
    Object.assign(window, { __labSamples: samples });
    new PerformanceObserver(list => { for (const e of list.getEntries()) samples.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(list => { for (const e of list.getEntries()) { const shift = e as PerformanceEntry & { hadRecentInput: boolean; value: number }; if (!shift.hadRecentInput) samples.cls += shift.value; } }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver(list => { for (const e of list.getEntries()) samples.longTasks.push(e.duration); }).observe({ type: 'longtask', buffered: true });
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForTimeout(1800);
  const report = await page.evaluate(() => ({
    ...(window as Window & { __labSamples?: object }).__labSamples,
    domElements: document.querySelectorAll('*').length,
    canvasCount: document.querySelectorAll('canvas').length,
  }));
  await info.attach('professional-home-lab-performance', {
    body: JSON.stringify({ conditions: 'Chromium; 390x844; 150ms latency; 1.6Mbps download; 4x CPU slowdown; lab only', ...report }, null, 2),
    contentType: 'application/json'
  });
  const { cls, lcp } = report as typeof report & { cls: number; lcp: number };
  expect(cls).toBeLessThanOrEqual(.1);
  expect(lcp).toBeGreaterThan(0);
  expect(lcp).toBeLessThanOrEqual(2500);
  expect(report.domElements).toBeLessThan(1000);
  expect(report.canvasCount).toBe(0);
});
