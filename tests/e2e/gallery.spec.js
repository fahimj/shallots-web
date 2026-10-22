import { test, expect } from '@playwright/test';

test('lightbox opens, navigates with arrows and closes with Escape', async ({ page }) => {
  await page.goto('/');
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
  await page.goto('/');
  const tile = page.locator('#gallery a[data-video]').first();
  const href = await tile.getAttribute('href');
  await tile.click();
  await expect(page.locator(`#gallery video[src="${href}"]`)).toHaveCount(1);
});
