const { test, expect } = require('@playwright/test');

// The Urdu Rich Editor (/urdu/urdu-editor) still showed English in several places on 26 Dec 2026: the Tools menu,
// the word and character counts, the PDF (print quality) button, the "What do you want to do next?" panel, and an
// old copy tip that a runtime script wrote back over the static page.

const URDU = /[\u0600-\u06FF]/;

async function openUrduRichEditor(page) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:8765)/, route => route.abort());
  await page.route('**/api/events', route => route.fulfill({ status: 202, body: '{}' }));
  await page.goto('/urdu/urdu-editor.html', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => {
    const editor = window.tinymce && window.tinymce.get('basic-example');
    return Boolean(editor && editor.initialized && window.WriteUrduTools);
  }, null, { timeout: 15000 });
  await page.evaluate(() => {
    const editor = window.tinymce.get('basic-example');
    editor.setContent('<p>یہ ایک آزمائشی جملہ ہے</p>');
    editor.fire('input');
    editor.fire('change');
  });
}

test('the Urdu Rich Editor shows its tools, counts and buttons in Urdu', async ({ page }) => {
  await openUrduRichEditor(page);

  await expect(page.locator('.editor-tools-menu > summary')).toHaveText(/ٹولز|اوزار/);
  await expect(page.locator('.editor-tools-menu')).toHaveAttribute('aria-label', URDU);
  await expect(page.locator('[data-word-count]')).toHaveText(/^[0-9۰-۹]+ (لفظ|الفاظ)$/);
  await expect(page.locator('[data-character-count]')).toHaveText(/^[0-9۰-۹]+ (حرف|حروف)$/);
  await expect(page.locator('#exportPdfPrint')).not.toContainText('print quality');
  await expect(page.locator('#exportPdfPrint')).toContainText(URDU);
  await expect(page.locator('[data-wu-community-toolbar-slot]')).toHaveAttribute('aria-label', URDU);
});

test('the copy tip on the Urdu Rich Editor names the Copy text button, not the Edit menu', async ({ page }) => {
  await openUrduRichEditor(page);
  await page.waitForTimeout(1500);
  const tips = await page.locator('.card-text li').allTextContents();
  expect(tips.join('\n')).not.toContain('Edit مینو');
  expect(tips.join('\n')).toContain('متن کاپی کریں');
});

test('the next-step panel on the Urdu Rich Editor is in Urdu', async ({ page }) => {
  await openUrduRichEditor(page);
  const panel = page.locator('[data-wu-next-step-version="2"]');
  await expect(panel).toBeVisible({ timeout: 10000 });
  await expect(panel.locator('h2')).toHaveText(URDU);
  await expect(panel.locator('.wu-continue-eyebrow')).toHaveText(URDU);
  await expect(panel.locator('.wu-continue-copy')).toHaveText(URDU);
  const labels = await panel.locator('.wu-continue-action strong, .wu-continue-action small').allTextContents();
  expect(labels.length).toBeGreaterThan(0);
  for (const label of labels) expect(label, label).toMatch(URDU);
});

test('the English Rich Editor keeps its English labels', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:8765)/, route => route.abort());
  await page.route('**/api/events', route => route.fulfill({ status: 202, body: '{}' }));
  await page.goto('/urdu-editor.html', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => Boolean(window.WriteUrduTools), null, { timeout: 15000 });
  await page.evaluate(() => { const e = window.tinymce.get('basic-example'); e.setContent('<p>یہ ایک جملہ ہے</p>'); e.fire('input'); e.fire('change'); });
  await expect(page.locator('.editor-tools-menu > summary')).toHaveText(/Tools/);
  await expect(page.locator('[data-word-count]')).toHaveText(/words?$/);
  await expect(page.locator('#exportPdfPrint')).toContainText('print quality');
  await expect(page.locator('[data-wu-next-step-version="2"] h2')).toHaveText('What do you want to do next?', { timeout: 10000 });
});
