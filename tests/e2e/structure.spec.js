import { test, expect } from '@playwright/test';

const PAGES = {
  '/': ['products', 'about', 'contact'],
  '/shallots/': ['origin', 'quality', 'specifications', 'logistics', 'gallery', 'contact'],
};

for (const [path, ids] of Object.entries(PAGES)) test.describe(path, () => {
  test('nav links and sections match one-to-one, in order', async ({ page }) => {
    await page.goto(path);
    const hrefs = await page.locator('#site-nav a').evaluateAll(as => as.map(a => a.getAttribute('href')));
    expect(hrefs).toEqual(ids.map(id => '#' + id));
    const sectionIds = await page.locator('main > section[id]').evaluateAll(s => s.map(e => e.id));
    expect(sectionIds).toEqual(ids);
  });

  test('exactly one h1', async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
  });

  test('no reference to resources/', async ({ page }) => {
    await page.goto(path);
    expect(await page.content()).not.toContain('resources/');
  });
});
