import { test, expect } from '@playwright/test';
import { WHATSAPP_NUMBER } from '../../site/js/config.js';

for (const path of ['/', '/shallots/']) test(`every WhatsApp link on ${path} uses the configured number and opens safely`, async ({ page }) => {
  await page.goto(path);
  const links = await page.locator('a[href^="https://wa.me/"]').evaluateAll(as =>
    as.map(a => ({ href: a.href, target: a.target, rel: a.rel })));
  expect(links.length).toBeGreaterThanOrEqual(2);
  for (const { href, target, rel } of links) {
    const url = new URL(href);
    expect(url.pathname).toBe(`/${WHATSAPP_NUMBER}`);
    expect(url.searchParams.get('text')).toBeTruthy();
    expect(target).toBe('_blank');
    expect(rel).toContain('noopener');
  }
});

for (const path of ['/', '/shallots/', '/id/', '/ms/shallots/']) test(`footer WhatsApp text on ${path} shows the configured number`, async ({ page }) => {
  await page.goto(path);
  const link = page.locator('footer a[href^="https://wa.me/"]');
  const digits = (await link.textContent()).replace(/\D/g, '');
  expect(digits).toBe(WHATSAPP_NUMBER);
});
