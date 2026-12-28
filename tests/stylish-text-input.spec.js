const { test, expect } = require('@playwright/test');

// Stylish Urdu text generator (2026-12-28 phone check). The box used to start
// with the example "آپ کا اردو نام" as real text, so a visitor who tapped and
// typed "ali" got "آپ کا اردو نامالی". And styles refreshed only on input
// events, while Google's control swaps the converted word in silently, so the
// styles and the copied text kept "ali" in English letters.

const SAMPLE = 'آپ کا اردو نام';
const firstPreview = page => page.locator('[data-stylish-results] .stylish-card-preview').first();

async function open(page) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::\d+)?(?:\/|$))/, route => route.abort());
  await page.route('**/api/events', route => route.fulfill({ status: 202, body: '{}' }));
  await page.goto('/stylish-urdu-text-generator', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await expect(page.locator('[data-stylish-results] .stylish-card button').first()).toBeVisible();
}

test('the box starts empty with a hint while the styles show the example', async ({ page }) => {
  await open(page);
  await expect(page.locator('#stylishText')).toHaveValue('');
  expect(await page.locator('#stylishText').getAttribute('placeholder')).toBeTruthy();
  await expect(firstPreview(page)).toContainText(SAMPLE);
});

test('typing replaces the example instead of joining it', async ({ page }) => {
  await open(page);
  await page.locator('#stylishText').click();
  await page.keyboard.type('ali', { delay: 60 });
  await expect(page.locator('#stylishText')).toHaveValue('ali');
  await expect(firstPreview(page)).toContainText('ali');
  await expect(firstPreview(page)).not.toContainText(SAMPLE);
});

test('styles and Copy pick up a word converted without an input event', async ({ page }) => {
  await open(page);
  await page.locator('#stylishText').click();
  await page.keyboard.type('ali ', { delay: 60 });
  await expect(firstPreview(page)).toContainText('ali');
  // What Google's control does after the Space: swap the word, fire nothing.
  await page.evaluate(() => { document.getElementById('stylishText').value = 'الی '; });
  await expect(firstPreview(page)).toContainText('الی', { timeout: 3000 });
  await expect(firstPreview(page)).not.toContainText('ali');

  await page.locator('[data-stylish-results] .stylish-card button').first().click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('الی');
  expect(copied).not.toContain('ali');
  expect(copied).not.toContain(SAMPLE);
});

test('text handed over from another tool still fills the box', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('writeUrdu.stylishText.incoming.v1', JSON.stringify({ version: 1, text: 'میرا نام', createdAt: new Date().toISOString() }));
  });
  await open(page);
  await expect(page.locator('#stylishText')).toHaveValue('میرا نام');
  await expect(firstPreview(page)).toContainText('میرا نام');
});
