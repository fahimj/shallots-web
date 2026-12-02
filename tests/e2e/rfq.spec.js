import { test, expect } from '@playwright/test';

async function fillValid(page, company = 'Selayang Fresh') {
  await page.fill('#rfq-name', 'Tan Wei');
  await page.fill('#rfq-company', company);
  await page.fill('#rfq-email', 'tan@selayang.my');
  await page.fill('#rfq-phone', '+60 12-345 6789');
  await page.fill('#rfq-destination', 'Port Klang, Malaysia');
  await page.check('#rfq-consent');
}

// Netlify Forms posts to the site root; only intercept the POST, not page loads.
const routePost = (page, handler) => page.route(url => url.pathname === '/', route =>
  route.request().method() === 'POST' ? handler(route) : route.continue());

test('success shows confirmation with WhatsApp enquiry', async ({ page }) => {
  await routePost(page, route => route.fulfill({ status: 200, contentType: 'text/html', body: 'ok' }));
  await page.goto('/shallots/');
  await fillValid(page, '台灣農產 & Co. #1');
  await page.click('#rfq button[type=submit]');
  const success = page.locator('#rfq-success');
  await expect(success).toBeVisible();
  const href = await success.locator('a.btn-wa').getAttribute('href');
  expect(new URL(href).searchParams.get('text')).toContain('Company: 台灣農產 & Co. #1');
});

test('submission names the product', async ({ page }) => {
  let body;
  await routePost(page, route => {
    body = new URLSearchParams(route.request().postData());
    return route.fulfill({ status: 200, contentType: 'text/html', body: 'ok' });
  });
  await page.goto('/shallots/');
  await fillValid(page);
  await page.click('#rfq button[type=submit]');
  await expect(page.locator('#rfq-success')).toBeVisible();
  expect(body.get('product')).toBe('Bima shallots');
  const text = new URL(await page.locator('#rfq-success a.btn-wa').getAttribute('href')).searchParams.get('text');
  expect(text).toContain('Product: Bima shallots');
});

test('server error keeps the form and offers WhatsApp', async ({ page }) => {
  await routePost(page, route => route.fulfill({ status: 500, body: 'nope' }));
  await page.goto('/shallots/');
  await fillValid(page);
  await page.click('#rfq button[type=submit]');
  await expect(page.locator('#rfq-error')).toBeVisible();
  await expect(page.locator('#rfq-email')).toHaveValue('tan@selayang.my');
  await expect(page.locator('#rfq button[type=submit]')).toBeEnabled();
});

test('invalid phone shows inline error', async ({ page }) => {
  await page.goto('/shallots/');
  await fillValid(page);
  await page.fill('#rfq-phone', '0812 3456 7890');
  await page.click('#rfq button[type=submit]');
  await expect(page.locator('#phone-error')).toHaveText('Please include your country code, e.g. +60 12 345 6789.');
  await expect(page.locator('#rfq-phone')).toBeFocused();
});

test('no-JS native submit is possible', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://localhost:4173/shallots/');
  const form = page.locator('#rfq');
  expect((await form.getAttribute('method')).toLowerCase()).toBe('post');
  expect(await form.getAttribute('action')).toBe('/');
  expect(await form.getAttribute('data-netlify')).toBe('true');
  await context.close();
});

test('no-JS empty submit is blocked by native validation', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  let posted = false;
  await routePost(page, route => { posted = true; return route.abort(); });
  await page.goto('http://localhost:4173/shallots/');
  await page.click('#rfq button[type=submit]');
  await page.waitForTimeout(300);
  expect(posted).toBe(false);
  await context.close();
});
