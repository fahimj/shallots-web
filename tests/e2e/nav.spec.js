import { test, expect } from '@playwright/test';

const IDS = ['origin', 'quality', 'specifications', 'logistics', 'gallery', 'contact'];

async function waitForScrollToSettle(page) {
  await page.waitForFunction(() => new Promise(resolve => {
    const start = window.scrollY;
    setTimeout(() => resolve(window.scrollY === start), 150);
  }));
}

for (const width of [375, 1440]) {
  test(`anchor jump leaves heading visible below sticky header at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/shallots/');
    for (const id of IDS) {
      const toggle = page.locator('.nav-toggle');
      if (await toggle.isVisible()) await toggle.click();
      await page.locator(`#site-nav a[href="#${id}"]`).click();
      await waitForScrollToSettle(page);
      const { top, headerHeight } = await page.evaluate(id => ({
        top: document.getElementById(`${id}-title`).getBoundingClientRect().top,
        headerHeight: document.querySelector('.site-header').offsetHeight,
      }), id);
      expect(top, `#${id}-title`).toBeGreaterThanOrEqual(headerHeight - 1);
    }
  });
}

test('reduced motion disables smooth scroll', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/shallots/');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
});

test('nav visible without JS at 375px', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 800 } });
  const page = await context.newPage();
  await page.goto('http://localhost:4173/shallots/');
  await expect(page.locator('#site-nav a[href="#contact"]')).toBeVisible();
  await context.close();
});

test('scroll spy highlights current section', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/shallots/');
  await page.locator('#specifications').scrollIntoViewIfNeeded();
  await page.evaluate(() => document.getElementById('specifications').scrollIntoView());
  await expect(page.locator('#site-nav a[href="#specifications"]')).toHaveAttribute('aria-current', 'true');
});

test('header fits on one row at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/shallots/');
  expect(await page.locator('.site-header').evaluate(h => h.offsetHeight)).toBeLessThanOrEqual(72);
});

for (const path of ['/', '/shallots/']) test(`header and footer show the company mark on ${path}`, async ({ page }) => {
  await page.goto(path);
  for (const sel of ['.site-header .brand', '.site-footer .brand-name']) {
    const bg = await page.locator(sel).evaluate(el => getComputedStyle(el, '::before').backgroundImage);
    expect(bg, sel).toContain('logo-mark.svg');
  }
});
