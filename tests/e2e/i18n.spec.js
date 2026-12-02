import { test, expect } from '@playwright/test';
import { STRINGS } from '../../site/js/strings.js';

const LANGS = [['', 'en'], ['id/', 'id'], ['ms/', 'ms']];
const PAGES = ['', 'shallots/'];

async function fillValid(page) {
  await page.fill('#rfq-name', 'Tan Wei');
  await page.fill('#rfq-company', 'Selayang Fresh');
  await page.fill('#rfq-email', 'tan@selayang.my');
  await page.fill('#rfq-phone', '+60 12-345 6789');
  await page.fill('#rfq-destination', 'Port Klang, Malaysia');
  await page.check('#rfq-consent');
}

for (const pg of PAGES) test(`each language has its own title on /${pg}`, async ({ page }) => {
  const titles = [];
  for (const [dir] of LANGS) {
    await page.goto(`/${dir}${pg}`);
    titles.push(await page.title());
  }
  expect(new Set(titles).size).toBe(3);
});

for (const pg of PAGES) for (const [dir, lang] of LANGS) {
  const path = `/${dir}${pg}`;
  test.describe(path, () => {
    test(`${lang} html lang and non-empty title`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      expect((await page.title()).length).toBeGreaterThan(10);
    });

    test(`${lang} no failed requests`, async ({ page }) => {
      const failures = [];
      const external = url => /fonts\.g|wa\.me/.test(url);
      page.on('response', res => { if (res.status() >= 400 && !external(res.url())) failures.push(`${res.status()} ${res.url()}`); });
      page.on('requestfailed', req => { if (!external(req.url())) failures.push(`failed ${req.url()}`); });
      await page.goto(path, { waitUntil: 'networkidle' });
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForLoadState('networkidle');
      expect(failures).toEqual([]);
    });

    test(`${lang} canonical self and 4 hreflang alternates`, async ({ page }) => {
      await page.goto(path);
      const canonical = await page.locator('link[rel=canonical]').getAttribute('href');
      expect(new URL(canonical).pathname).toBe(path);
      const alternates = await page.locator('link[rel=alternate][hreflang]').evaluateAll(ls =>
        ls.map(l => [l.getAttribute('hreflang'), new URL(l.href).pathname]));
      expect(alternates).toEqual([['en', `/${pg}`], ['id', `/id/${pg}`], ['ms', `/ms/${pg}`], ['x-default', `/${pg}`]]);
    });

    test(`${lang} meta description 120–160 chars`, async ({ page }) => {
      await page.goto(path);
      const description = await page.locator('meta[name="description"]').getAttribute('content');
      expect(description.length).toBeGreaterThanOrEqual(120);
      expect(description.length).toBeLessThanOrEqual(160);
    });

    if (pg === 'shallots/') test(`${lang} RFQ validation in page language`, async ({ page }) => {
      await page.goto(path);
      await page.click('#rfq button[type=submit]');
      await expect(page.locator('#name-error')).toHaveText(STRINGS[lang].errors.name);
    });

    if (pg === 'shallots/') test(`${lang} RFQ sends English values and language`, async ({ page }) => {
      let body;
      await page.route(url => url.pathname === '/', route => {
        if (route.request().method() !== 'POST') return route.continue();
        body = new URLSearchParams(route.request().postData());
        return route.fulfill({ status: 200, contentType: 'text/html', body: 'ok' });
      });
      await page.goto(path);
      await fillValid(page);
      await page.click('#rfq button[type=submit]');
      const success = page.locator('#rfq-success');
      await expect(success).toBeVisible();
      expect(body.has('grade')).toBe(false);
      expect(body.get('form-name')).toBe('rfq');
      expect(body.get('incoterm')).toBe('FOB Tanjung Emas');
      expect(body.get('volume')).toBe('Trial 1×20ft');
      expect(body.get('language')).toBe(lang);
      const text = new URL(await success.locator('a.btn-wa').getAttribute('href')).searchParams.get('text');
      expect(text.startsWith(STRINGS[lang].whatsapp.intro)).toBe(true);
    });

    test(`${lang} switcher marks current page and links to the others`, async ({ page }) => {
      await page.goto(path);
      const current = page.locator('.lang-switch a[aria-current="page"]');
      await expect(current).toHaveCount(1);
      await expect(current).toHaveAttribute('hreflang', lang);
      const [targetDir, targetLang] = LANGS.find(([, l]) => l !== lang);
      await page.click(`.lang-switch a[hreflang="${targetLang}"]`);
      expect(new URL(page.url()).pathname).toBe(`/${targetDir}${pg}`);
      await expect(page.locator('html')).toHaveAttribute('lang', targetLang);
    });

    test(`${lang} in-page nav stays on the same page`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(path);
      await page.click('#site-nav a[href="#contact"]');
      const url = new URL(page.url());
      expect(url.pathname).toBe(path);
      expect(url.hash).toBe('#contact');
    });
  });
}
