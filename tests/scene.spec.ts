import { test, expect, type Page } from '@playwright/test';

// Baseline recorded 2026-12-14 before the cinematic hero (see the design spec).
const BASELINE_LCP_MAX_MS = 1232;
const BASELINE_CLS_MAX = 0.024;

const hero = (page: Page) => page.locator('.cinema-hero');
const canvasCount = (page: Page) => page.evaluate(() => [...document.querySelectorAll('canvas')].filter(c => c.getBoundingClientRect().width > 0 && getComputedStyle(c.parentElement!).display !== 'none').length);

async function scrollHeroTo(page: Page, progress: number) {
  await page.evaluate((p) => {
    const section = document.querySelector<HTMLElement>('.cinema-hero')!;
    const header = document.querySelector('.site-header')!.getBoundingClientRect().bottom;
    const top = section.getBoundingClientRect().top + scrollY - header;
    scrollTo(0, top + section.offsetHeight * .35 * p);
  }, progress);
}

async function expectOnTop(page: Page, selector: string) {
  const hit = await page.locator(selector).first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!top && (top === el || el.contains(top));
  });
  expect(hit, `${selector} is covered`).toBe(true);
}

test.describe('desktop cinematic hero', () => {
  test('hero is readable and actionable before and with the scene', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('I build systems for messy real-world problems.');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 8000 });
    expect(await canvasCount(page)).toBe(1);
    await expectOnTop(page, '.cinema-hero h1');
    for (const name of ['Explore the work', 'Download CV', 'Discuss a role']) {
      await expectOnTop(page, `.cinema-actions >> text=${name}`);
    }
    await expect(page.locator('[data-caption="field"]')).toBeVisible();
    await expect(page.locator('[data-caption="field"]')).toHaveText('Raw signal: scattered, noisy, incomplete.');
  });

  test('the story starts moving with the first scroll', async ({ page }) => {
    await page.goto('/');
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 8000 });
    const height = await hero(page).evaluate(el => (el as HTMLElement).offsetHeight);
    await page.evaluate(y => scrollTo(0, y), Math.ceil(height * .35 * .32));
    await expect(hero(page)).toHaveAttribute('data-scene-stage', 'system');
  });

  test('scroll tells field → system → product', async ({ page }) => {
    await page.goto('/');
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 8000 });
    const steps = [
      [0.45, 'system', 'Organized: sources connected, gaps kept visible.'],
      [0.85, 'product', 'A decision you can act on — and what is still unknown.'],
      [0, 'field', 'Raw signal: scattered, noisy, incomplete.'],
    ] as const;
    for (const [progress, stage, caption] of steps) {
      await scrollHeroTo(page, progress);
      await expect(hero(page)).toHaveAttribute('data-scene-stage', stage);
      await expect(page.locator(`[data-caption="${stage}"]`)).toHaveText(caption);
      await expect(page.locator(`[data-caption="${stage}"]`)).toBeVisible();
      await expect(page.locator('.cinema-stage-caption:visible')).toHaveCount(1);
      const copper = await page.locator('.cinema-hero h1 em').evaluate(el => getComputedStyle(el).color);
      const colorOf = (s: string) => page.locator(`.cinema-pipeline [data-stage="${s}"] b`).evaluate(el => getComputedStyle(el).color);
      await expect.poll(() => colorOf(stage)).toBe(copper);
      for (const other of ['field', 'system', 'product'].filter(s => s !== stage)) {
        await expect.poll(() => colorOf(other)).not.toBe(copper);
      }
    }
  });

  test('fast scroll before the scene loads recovers', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1000);
    await page.evaluate(() => scrollTo(0, 0));
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 8000 });
    await expect(hero(page)).toHaveAttribute('data-scene-stage', 'field');
    expect(errors).toEqual([]);
  });

  test('language switch keeps exactly one canvas', async ({ page }) => {
    await page.goto('/');
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 8000 });
    await page.getByRole('link', { name: 'Español' }).click();
    await expect(page).toHaveURL(/\/es$/);
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 8000 });
    expect(await canvasCount(page)).toBe(1);
    await expect(page.locator('[data-caption="field"]')).toHaveText('Señal cruda: dispersa, ruidosa, incompleta.');
  });

  test('open a case and return home', async ({ page }) => {
    await page.goto('/');
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 8000 });
    await page.locator('.cinema-project-placaclara').getByRole('link', { name: 'View project' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('PlacaClara');
    expect(await canvasCount(page)).toBe(0);
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('I build systems for messy real-world problems.');
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 8000 });
    expect(await canvasCount(page)).toBe(1);
  });

  test('resizing below desktop detaches the scene and restores the photo', async ({ page }) => {
    await page.goto('/');
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 8000 });
    await page.setViewportSize({ width: 600, height: 900 });
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'false');
    expect(await canvasCount(page)).toBe(0);
    await expect.poll(() => page.locator('.hero-background').evaluate(el => Number(getComputedStyle(el).opacity))).toBeGreaterThan(.9);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 8000 });
  });

  test('without WebGL the photo stays and captions still follow scroll', async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type === 'webgl2' || type === 'webgl') return null;
        return (original as (...args: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof original;
    });
    await page.goto('/');
    await page.waitForTimeout(1500);
    expect(await canvasCount(page)).toBe(0);
    await scrollHeroTo(page, .45);
    await expect(hero(page)).toHaveAttribute('data-scene-stage', 'system');
  });

  test('a lost WebGL context restores the photo, and the scene comes back', async ({ page }) => {
    await page.goto('/');
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 8000 });
    await page.evaluate(() => { const gl = document.querySelector<HTMLCanvasElement>('.cinema-scene-canvas')!.getContext('webgl2')!; Object.assign(window, { __lose: gl.getExtension('WEBGL_lose_context') }); (window as unknown as { __lose: WEBGL_lose_context }).__lose.loseContext(); });
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'false');
    await page.evaluate(() => (window as unknown as { __lose: WEBGL_lose_context }).__lose.restoreContext());
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 8000 });
  });

  test('scroll stays smooth', async ({ page }, info) => {
    await page.addInitScript(() => {
      const samples = { frames: [] as number[], longTasks: [] as number[] };
      Object.assign(window, { __smooth: samples });
      new PerformanceObserver(list => { for (const e of list.getEntries()) samples.longTasks.push(e.duration); }).observe({ type: 'longtask' });
      let last = 0;
      const tick = (now: number) => { if (last) samples.frames.push(now - last); last = now; requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
    await page.goto('/');
    await expect(hero(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 8000 });
    await page.evaluate(() => { const s = window as unknown as { __smooth: { frames: number[]; longTasks: number[] } }; s.__smooth.frames.length = 0; s.__smooth.longTasks.length = 0; });
    const end = await page.locator('.cinema-deeper').evaluate(el => el.getBoundingClientRect().top + scrollY);
    for (let y = 0; y < end; y += 120) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(50); }
    const report = await page.evaluate(() => {
      const { frames, longTasks } = (window as unknown as { __smooth: { frames: number[]; longTasks: number[] } }).__smooth;
      const sorted = [...frames].sort((a, b) => a - b);
      const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
      return { frames: frames.length, p50: at(.5), p95: at(.95), max: sorted.at(-1), longTasks };
    });
    await info.attach('scroll-smoothness', { body: JSON.stringify({ conditions: 'Chromium SwiftShader software GL, 1440x900, lab only', ...report }, null, 2), contentType: 'application/json' });
    expect(Math.max(0, ...report.longTasks)).toBeLessThanOrEqual(100);
  });
});

test.describe('static hero variants', () => {
  for (const [label, setup] of [
    ['mobile', async (page: Page) => { await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/'); }],
    ['reduced motion', async (page: Page) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/'); }],
    ['scene=off', async (page: Page) => { await page.goto('/?scene=off'); }],
  ] as const) {
    test(`${label} shows the photo hero without a canvas`, async ({ page }) => {
      await setup(page);
      await page.waitForTimeout(1500);
      expect(await canvasCount(page)).toBe(0);
      await expect(page.locator('.hero-background')).toBeVisible();
      expect(await page.locator('.hero-background').evaluate(el => Number(getComputedStyle(el).opacity))).toBeGreaterThan(.9);
      await expect(page.getByRole('link', { name: 'Explore the work', exact: true }).first()).toBeVisible();
      await expect(page.getByRole('link', { name: 'Download CV', exact: true }).first()).toBeVisible();
    });
  }

  test('mobile keeps the presentation without overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  for (const route of ['/systems', '/about', '/systems/placaclara']) {
    test(`${route} has no canvas`, async ({ page }) => {
      await page.goto(route);
      await page.waitForTimeout(1000);
      expect(await canvasCount(page)).toBe(0);
    });
  }
});

test('lab performance stays within the recorded baseline', async ({ page }, info) => {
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
    resources: performance.getEntriesByType('resource').map(e => {
      const r = e as PerformanceResourceTiming;
      return { name: r.name, transfer: r.transferSize, encoded: r.encodedBodySize };
    }),
    domElements: document.querySelectorAll('*').length,
    canvasCount: document.querySelectorAll('canvas').length,
  }));
  await info.attach('lab-performance', {
    body: JSON.stringify({ conditions: 'Chromium; 390x844; 150ms latency; 1.6Mbps download; 4x CPU slowdown; lab only', ...report }, null, 2),
    contentType: 'application/json'
  });
  const { cls, lcp } = report as typeof report & { cls: number; lcp: number };
  expect(cls).toBeLessThanOrEqual(Math.min(.1, BASELINE_CLS_MAX));
  expect(lcp).toBeGreaterThan(0);
  expect(lcp).toBeLessThanOrEqual(Math.min(4000, BASELINE_LCP_MAX_MS));
  expect(report.domElements).toBeLessThan(1400);
  expect(report.canvasCount).toBe(0);
});
