import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/'); });

test('hero introduces the company, not one product', async ({ page }) => {
  await expect(page.locator('h1')).toHaveText('Indonesian Agricultural Exports, Handled with Amanah.');
  await expect(page.locator('.hero a[href="#products"]')).toBeVisible();
});

test('product grid: shallots internal, black cincau external', async ({ page }) => {
  const cards = page.locator('#products .product-card');
  await expect(cards).toHaveCount(2);

  const shallots = cards.nth(0).locator('a');
  await expect(shallots).toHaveAttribute('href', 'shallots/');
  await expect(shallots).not.toHaveAttribute('target', '_blank');
  await expect(shallots.locator('h3')).toHaveText('Bima Red Shallots');

  const cincau = cards.nth(1).locator('a');
  await expect(cincau).toHaveAttribute('href', 'https://blackcincau.com/');
  await expect(cincau).toHaveAttribute('target', '_blank');
  expect(await cincau.getAttribute('rel')).toContain('noopener');
  expect(await cincau.getAttribute('rel')).not.toContain('nofollow');
  await expect(cincau).toContainText('(opens in a new tab)');
  await expect(cincau.locator('img')).toHaveAttribute('src', /cincau-drying-field/);
});

test('blackcincau.com is linked once, from the product grid', async ({ page }) => {
  await expect(page.locator('a[href*="blackcincau.com"]')).toHaveCount(1);
});

test('shallots card opens the shallots page', async ({ page }) => {
  await page.locator('#products a[href="shallots/"]').click();
  await expect(page).toHaveURL(/\/shallots\/$/);
  await expect(page.locator('h1')).toHaveText('Premium Bima Shallots, Inspected Twice Before Export.');
});

test('about shows credentials', async ({ page }) => {
  await expect(page.locator('#about')).toContainText('PT Mitra Amanah Internasional');
  await expect(page.locator('#about')).toContainText('Mitra Amanah Export');
  await expect(page.locator('#about')).not.toContainText('NIB');
  await expect(page.locator('footer')).not.toContainText('NIB');
});

test('contact sends quotation requests to the shallots form', async ({ page }) => {
  await page.locator('#contact a[href="shallots/#contact"]').click();
  await expect(page).toHaveURL(/\/shallots\/#contact$/);
  await expect(page.locator('#rfq')).toBeVisible();
});

test('WhatsApp enquiry is general, not shallot-specific', async ({ page }) => {
  const href = await page.locator('.hero a.btn-wa').getAttribute('href');
  const text = new URL(href).searchParams.get('text');
  expect(text).toContain('your export products');
  expect(text).not.toMatch(/shallot/i);
});

test('has no RFQ form or gallery', async ({ page }) => {
  await expect(page.locator('#rfq')).toHaveCount(0);
  await expect(page.locator('#gallery')).toHaveCount(0);
});

for (const [from, to] of [['/#specifications', '/shallots/#specifications'], ['/id/#gallery', '/id/shallots/#gallery']]) {
  test(`old anchor ${from} redirects to ${to}`, async ({ page }) => {
    await page.goto(from);
    await expect(page).toHaveURL(new RegExp(`${to.replace(/\//g, '\\/')}$`));
  });
}

test('#about and #contact stay on the homepage', async ({ page }) => {
  await page.goto('/#contact');
  await page.waitForLoadState('networkidle');
  expect(new URL(page.url()).pathname).toBe('/');
});
