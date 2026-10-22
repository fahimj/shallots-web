import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/'); });

test('hero copy is verbatim', async ({ page }) => {
  await expect(page.locator('h1')).toHaveText('Premium Bima Shallots, Inspected Twice Before Export.');
  await expect(page.locator('.hero')).toContainText('BIMA (NTB) HARVEST • YOGYAKARTA GRADING HUB • PORT OF TANJUNG EMAS (SEMARANG)');
  await expect(page.locator('.hero')).toContainText(
    'Grown in the volcanic soils of Bima, NTB, and naturally cured. Re-graded bulb-by-bulb in Yogyakarta, then shipped FOB from Port of Tanjung Emas, Semarang.');
  await expect(page.locator('.hero a[href="#contact"]')).toHaveText('Request FOB Semarang Quotation');
});

test('hero shows 4 badges', async ({ page }) => {
  const badges = page.locator('.hero .badge');
  await expect(badges).toHaveCount(4);
  await expect(badges.first()).toContainText('Bima, NTB');
});

test('hero image is eager and prioritised', async ({ page }) => {
  const img = page.locator('.hero img');
  await expect(img).toHaveAttribute('fetchpriority', 'high');
  expect(await img.getAttribute('loading')).not.toBe('lazy');
});

test('quality section has 4 steps, two tagged as inspection points', async ({ page }) => {
  await expect(page.locator('#quality .step')).toHaveCount(4);
  expect(await page.locator('#quality .step-tag').allTextContents()).toEqual(['Inspection Point 1', 'Inspection Point 2']);
  await expect(page.locator('#quality')).toContainText('Badan Karantina Indonesia (Barantin)');
});

test('harvest calendar has 12 months and is flagged', async ({ page }) => {
  await expect(page.locator('#origin [data-month]')).toHaveCount(12);
  await expect(page.locator('#origin [data-todo="harvest-calendar"]')).toHaveCount(1);
});

test('all images have alt, width and height', async ({ page }) => {
  const bad = await page.locator('img').evaluateAll(imgs => imgs
    .filter(i => !i.getAttribute('alt') || !i.getAttribute('width') || !i.getAttribute('height'))
    .map(i => i.outerHTML.slice(0, 120)));
  expect(bad).toEqual([]);
});
