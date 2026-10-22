import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/'); });

test('title and description', async ({ page }) => {
  await expect(page).toHaveTitle('Amanah Indo Trade | Indonesian Bima Shallot Exporter — FOB Semarang');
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

test('JSON-LD has Organization and Product without fabricated offers', async ({ page }) => {
  const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(t => JSON.parse(t));
  const org = blocks.find(b => b['@type'] === 'Organization');
  const product = blocks.find(b => b['@type'] === 'Product');
  expect(org.legalName).toBe('PT Mitra Amanah Internasional');
  expect(org.brand.name).toBe('Amanah Indo Trade');
  expect(product).toBeTruthy();
  expect(product).not.toHaveProperty('offers');
  expect(product).not.toHaveProperty('aggregateRating');
});

test('robots.txt and sitemap.xml are served', async ({ request }) => {
  expect((await request.get('/robots.txt')).status()).toBe(200);
  expect((await request.get('/sitemap.xml')).status()).toBe(200);
});
