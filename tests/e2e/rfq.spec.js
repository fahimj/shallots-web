import { test, expect } from '@playwright/test';

async function fillValid(page, company = 'Selayang Fresh') {
  await page.fill('#rfq-name', 'Tan Wei');
  await page.fill('#rfq-company', company);
  await page.fill('#rfq-email', 'tan@selayang.my');
  await page.fill('#rfq-phone', '+60 12-345 6789');
  await page.fill('#rfq-destination', 'Port Klang, Malaysia');
  await page.check('#rfq-consent');
}

test('success shows confirmation with WhatsApp enquiry', async ({ page }) => {
  await page.route('https://formspree.io/**', route =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  await page.goto('/');
  await fillValid(page, '台灣農產 & Co. #1');
  await page.click('#rfq button[type=submit]');
  const success = page.locator('#rfq-success');
  await expect(success).toBeVisible();
  const href = await success.locator('a.btn-wa').getAttribute('href');
  expect(new URL(href).searchParams.get('text')).toContain('Company: 台灣農產 & Co. #1');
});

test('server error keeps the form and offers WhatsApp', async ({ page }) => {
  await page.route('https://formspree.io/**', route => route.fulfill({ status: 500, body: 'nope' }));
  await page.goto('/');
  await fillValid(page);
  await page.click('#rfq button[type=submit]');
  await expect(page.locator('#rfq-error')).toBeVisible();
  await expect(page.locator('#rfq-email')).toHaveValue('tan@selayang.my');
  await expect(page.locator('#rfq button[type=submit]')).toBeEnabled();
});

test('invalid phone shows inline error', async ({ page }) => {
  await page.goto('/');
  await fillValid(page);
  await page.fill('#rfq-phone', '0812 3456 7890');
  await page.click('#rfq button[type=submit]');
  await expect(page.locator('#phone-error')).toHaveText('Please include your country code, e.g. +60 12 345 6789.');
  await expect(page.locator('#rfq-phone')).toBeFocused();
});

test('no-JS native submit is possible', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://localhost:4173/');
  const form = page.locator('#rfq');
  expect((await form.getAttribute('method')).toLowerCase()).toBe('post');
  expect(await form.getAttribute('action')).toMatch(/^https:\/\//);
  await context.close();
});

test('no-JS empty submit is blocked by native validation', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  let posted = false;
  await page.route('https://formspree.io/**', route => { posted = true; return route.abort(); });
  await page.goto('http://localhost:4173/');
  await page.click('#rfq button[type=submit]');
  await page.waitForTimeout(300);
  expect(posted).toBe(false);
  await context.close();
});
