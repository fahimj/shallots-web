import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PATHS = ['/', '/id/', '/ms/', '/shallots/', '/id/shallots/', '/ms/shallots/'];

for (const path of PATHS) for (const width of [320, 375, 768, 1024, 1440]) {
  test(`no horizontal scroll at ${width}px on ${path}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  });
}

for (const path of PATHS) for (const width of [320, 375, 390]) {
  test(`mobile header fits at ${width}px on ${path}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(path);
    const toggle = await page.locator('.nav-toggle').boundingBox();
    expect(toggle.x + toggle.width).toBeLessThanOrEqual(width);
    const brand = page.locator('.site-header .brand-name');
    const { height, lineHeight } = await brand.evaluate(el => ({
      height: el.getBoundingClientRect().height,
      lineHeight: parseFloat(getComputedStyle(el).lineHeight),
    }));
    expect(height).toBeLessThan(lineHeight * 1.5);
    await expect(page.locator('.lang-switch')).toBeVisible();
  });
}

for (const path of PATHS) for (const width of [375, 1440]) {
  test(`axe has no serious or critical violations at ${width}px on ${path}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const serious = results.violations
      .map(v => ({ ...v, nodes: v.nodes.filter(n => !(v.id === 'color-contrast' && n.html.includes('class="todo"'))) }))
      .filter(v => v.nodes.length && ['serious', 'critical'].includes(v.impact))
      .map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`);
    expect(serious).toEqual([]);
  });
}

for (const path of ['/', '/shallots/']) test(`initial page weight under 1.5 MB on ${path}`, async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  let total = 0;
  page.on('response', async res => {
    try { total += (await res.body()).length; } catch { /* redirects have no body */ }
  });
  await page.goto(path, { waitUntil: 'networkidle' });
  expect(total).toBeLessThan(1.5 * 1024 * 1024);
});

test('keyboard can reach the RFQ submit button', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/shallots/');
  let reached = false;
  for (let i = 0; i < 120 && !reached; i++) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate(() => document.activeElement?.matches('#rfq button[type=submit]') ?? false);
  }
  expect(reached).toBe(true);
});

test('web fonts do not block rendering', async ({ request }) => {
  const html = (await (await request.get('/')).text()).replace(/<noscript>[\s\S]*?<\/noscript>/g, '');
  expect(html).not.toMatch(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com/);
  expect(html).toMatch(/<link rel="preload" as="style" href="https:\/\/fonts\.googleapis\.com/);
});
