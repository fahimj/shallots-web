import { test, expect } from '@playwright/test';

test('lightbox opens, navigates with arrows and closes with Escape', async ({ page }) => {
  await page.goto('/shallots/');
  const first = page.locator('#gallery [data-lightbox]').first();
  await first.click();
  const dialog = page.locator('dialog.lightbox');
  await expect(dialog).toBeVisible();
  const img = dialog.locator('.lightbox-img');
  const before = await img.getAttribute('src');
  await page.keyboard.press('ArrowRight');
  await expect(img).not.toHaveAttribute('src', before);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(first).toBeFocused();
});

test('video tile loads the video on click', async ({ page }) => {
  await page.goto('/shallots/');
  const tile = page.locator('#gallery a[data-video]').first();
  const href = await tile.getAttribute('href');
  await tile.click();
  await expect(page.locator(`#gallery video[src="${href}"]`)).toHaveCount(1);
});

test('lightbox links open the largest available image', async ({ page, request }) => {
  const dims = await (await request.get('/assets/media/dimensions.json')).json();
  await page.goto('/shallots/');
  const hrefs = await page.locator('#gallery [data-lightbox]').evaluateAll(as => as.map(a => a.getAttribute('href')));
  for (const href of hrefs) {
    const [, name, width] = href.match(/assets\/media\/(.+)-(\d+)\.jpg$/);
    expect(+width, name).toBe(dims[name].widths.at(-1));
  }
});
