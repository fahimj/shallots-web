import { test, expect } from '@playwright/test';

test('home title and description', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Mitra Amanah Export | Indonesian Exporter of Bima Shallots & Black Cincau');
  const description = await page.locator('meta[name="description"]').getAttribute('content');
  expect(description.length).toBeGreaterThanOrEqual(120);
  expect(description.length).toBeLessThanOrEqual(160);
});

test('home JSON-LD is the Organization with both brands, and no Product', async ({ page }) => {
  await page.goto('/');
  const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(t => JSON.parse(t));
  expect(blocks.map(b => b['@type'])).toEqual(['Organization']);
  expect(blocks[0].legalName).toBe('PT Mitra Amanah Internasional');
  expect(blocks[0].brand.map(b => b.name)).toEqual(['Mitra Amanah Export', 'Black Cincau']);
  expect(blocks[0].brand[1].url).toBe('https://blackcincau.com/');
  expect(new URL(blocks[0].logo).pathname).toBe('/assets/brand/logo-512.png');
});

test('logo, favicon and touch icon are served', async ({ request }) => {
  for (const path of ['/assets/brand/logo-512.png', '/assets/brand/logo-mark.svg', '/favicon.svg', '/apple-touch-icon.png']) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test.describe('shallots page', () => {
test.beforeEach(async ({ page }) => { await page.goto('/shallots/'); });

test('title and description', async ({ page }) => {
  await expect(page).toHaveTitle('Mitra Amanah Export | Indonesian Bima Shallot Exporter — FOB Semarang');
  const description = await page.locator('meta[name="description"]').getAttribute('content');
  expect(description.length).toBeGreaterThanOrEqual(120);
  expect(description.length).toBeLessThanOrEqual(160);
  expect(description).toMatch(/shallot/i);
});

test('social and canonical tags', async ({ page }) => {
  for (const prop of ['og:title', 'og:description', 'og:image', 'og:type', 'og:url']) {
    expect(await page.locator(`meta[property="${prop}"]`).getAttribute('content'), prop).toBeTruthy();
  }
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('link[rel="icon"]')).toHaveCount(1);
});

test('JSON-LD has the Product without fabricated offers', async ({ page }) => {
  const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(t => JSON.parse(t));
  const product = blocks.find(b => b['@type'] === 'Product');
  expect(product.brand.name).toBe('Mitra Amanah Export');
  expect(product).not.toHaveProperty('offers');
  expect(product).not.toHaveProperty('aggregateRating');
});
});

test('robots.txt and sitemap.xml are served', async ({ request }) => {
  expect((await request.get('/robots.txt')).status()).toBe(200);
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  const locs = [...(await sitemap.text()).matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map(m => m[1]);
  expect(locs).toEqual(['/', '/id/', '/ms/', '/shallots/', '/id/shallots/', '/ms/shallots/']);
});
