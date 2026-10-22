import { test, expect } from '@playwright/test';
import { WHATSAPP_NUMBER } from '../../site/js/config.js';

test('every WhatsApp link uses the configured number and opens safely', async ({ page }) => {
  await page.goto('/');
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
