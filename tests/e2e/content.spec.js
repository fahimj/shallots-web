import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/shallots/'); });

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

test('hero background photo is decorative CSS, not an img', async ({ page }) => {
  await expect(page.locator('.hero img')).toHaveCount(1);
  const bg = page.locator('.hero .hero-bg');
  await expect(bg).toHaveAttribute('aria-hidden', 'true');
  const image = await bg.evaluate(el => getComputedStyle(el, '::before').backgroundImage);
  expect(image).toContain('warehouse-curing-pile');
});

test('quality section has 4 steps, two tagged as inspection points', async ({ page }) => {
  await expect(page.locator('#quality .step')).toHaveCount(4);
  expect(await page.locator('#quality .step-tag').allTextContents()).toEqual(['Inspection Point 1', 'Inspection Point 2']);
  await expect(page.locator('#quality')).toContainText('Badan Karantina Indonesia (Barantin)');
});

test('harvest calendar has 12 months', async ({ page }) => {
  await expect(page.locator('#origin [data-month]')).toHaveCount(12);
});

test('all images have alt, width and height', async ({ page }) => {
  const bad = await page.locator('img:not(.lightbox-img)').evaluateAll(imgs => imgs
    .filter(i => !i.getAttribute('alt') || !i.getAttribute('width') || !i.getAttribute('height'))
    .map(i => i.outerHTML.slice(0, 120)));
  expect(bad).toEqual([]);
});

test('spec table has the spec rows in order', async ({ page }) => {
  expect(await page.locator('#specifications th[scope="row"]').allTextContents()).toEqual([
    'Product', 'Origin', 'Variety', 'Grade', 'Bulb size', 'Curing', 'Defects', 'Pungency / Aroma',
    'Packaging', 'Container load', 'Container type & settings', 'Samples', 'Payment terms',
  ]);
  await expect(page.locator('#specifications')).toContainText('Single export grade');
  await expect(page.locator('#specifications')).not.toContainText('Grade A');
  await expect(page.locator('#specifications')).not.toContainText('Grade Super');
  await expect(page.locator('#rfq-grade')).toHaveCount(0);
});

test('no moisture figure shown', async ({ page }) => {
  expect(await page.locator('#specifications').innerText()).not.toMatch(/moisture/i);
});

test('logistics lists 4 route stops and 4 documents', async ({ page }) => {
  await expect(page.locator('#logistics .route li')).toHaveCount(4);
  await expect(page.locator('#logistics .documents li')).toHaveCount(4);
  await expect(page.locator('#logistics .documents')).toContainText('Phytosanitary Certificate — issued by Badan Karantina Indonesia (Barantin)');
});

test('transit times only for confirmed markets', async ({ page }) => {
  await expect(page.locator('#logistics .transit li')).toHaveCount(3);
  await expect(page.locator('#logistics')).toContainText('Estimated sea transit; varies with vessel schedule and transshipment');
});

test('footer repeats nav links and links home', async ({ page }) => {
  expect(await page.locator('footer a[href^="#"]').count()).toBeGreaterThanOrEqual(6);
  await expect(page.locator('footer a[href="../"]')).toHaveCount(1);
});

test('breadcrumb links back to the homepage', async ({ page }) => {
  const crumb = page.locator('.breadcrumb');
  await expect(crumb.locator('[aria-current="page"]')).toHaveText('Bima Shallots');
  await crumb.locator('a').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('#products')).toBeVisible();
});

test('about section lives on the homepage, not here', async ({ page }) => {
  await expect(page.locator('#about')).toHaveCount(0);
});
