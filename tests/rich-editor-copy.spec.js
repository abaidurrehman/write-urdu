const { test, expect } = require('@playwright/test');

// Phones have no Edit menu or keyboard shortcut in the Rich Editor, so before this button the only way to copy was a
// long press inside the editor. From 12 to 26 Dec 2026, 187 phone writers produced Urdu and only 9 copies were
// recorded. A Copy text button sits first in the Tools card and copies the formatted document plus plain text.

const TEXT = 'یہ ایک آزمائشی جملہ ہے';

async function openRichEditor(page, path = '/urdu-editor.html') {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:8765)/, route => route.abort());
  await page.route('**/api/events', route => route.fulfill({ status: 202, body: '{}' }));
  await page.addInitScript(() => {
    window.__outcomes = [];
    document.addEventListener('write-urdu:outcome', event => window.__outcomes.push(event.detail && event.detail.name));
  });
  await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => {
    const editor = window.tinymce && window.tinymce.get('basic-example');
    return Boolean(editor && editor.initialized && window.WriteUrduTools);
  }, null, { timeout: 15000 });
}

const copyButton = page => page.locator('[data-write-urdu-copy]').first();

test('Copy text copies the document as formatted and plain text and confirms it', async ({ page }) => {
  await openRichEditor(page);
  await page.evaluate(text => window.tinymce.get('basic-example').setContent('<p><strong>' + text + '</strong></p>'), TEXT);

  const button = copyButton(page);
  await expect(button).toBeVisible();
  await expect(button).toContainText('Copy text');
  // It leads the export group, ahead of Word.
  const order = await page.evaluate(() => {
    const group = document.querySelector('[data-write-urdu-copy]').closest('.home-actions-group');
    const buttons = [...group.querySelectorAll('button')];
    return [buttons.indexOf(document.querySelector('[data-write-urdu-copy]')), buttons.indexOf(document.getElementById('exportWord'))];
  });
  expect(order[0]).toBeLessThan(order[1]);

  await button.click();
  await expect(page.locator('#appNotifications')).toContainText('Urdu text copied to the clipboard.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(TEXT);
  const html = await page.evaluate(async () => {
    const items = await navigator.clipboard.read();
    const item = items.find(entry => entry.types.includes('text/html'));
    return item ? (await item.getType('text/html')).text() : '';
  });
  expect(html).toContain('<strong>');
  expect(html).toContain(TEXT);
  await expect.poll(() => page.evaluate(() => window.__outcomes)).toContain('copy_completed');
});

test('Copy text with an empty document asks for text instead of copying nothing', async ({ page }) => {
  await openRichEditor(page);
  await page.evaluate(() => window.tinymce.get('basic-example').setContent(''));
  await copyButton(page).click();
  await expect(page.locator('#appNotifications')).toContainText('Type some Urdu text before copying.');
  expect(await page.evaluate(() => window.__outcomes)).not.toContain('copy_completed');
});

test('on phones Copy text is on the first row of the Tools card', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone layout');
  await openRichEditor(page);
  await page.evaluate(text => window.tinymce.get('basic-example').setContent('<p>' + text + '</p>'), TEXT);
  const tops = await page.evaluate(() => ({
    copy: Math.round(document.querySelector('[data-write-urdu-copy]').getBoundingClientRect().top),
    word: Math.round(document.getElementById('exportWord').getBoundingClientRect().top)
  }));
  expect(tops.copy).toBeLessThanOrEqual(tops.word);
});

// The Tools card copy sits below the editor on phones (y≈885 on a Pixel 7, past the fold), so it is off-screen while
// writing. 30 Dec 2026: 18 copies from 56 phone writers vs 269 from 102 on desktop. A second Copy sits on the editor's
// title strip, right above the formatting toolbar, so it shares the screen with the first lines of the document.
const stripCopy = page => page.locator('.rich-editor-strip-copy');

test('on phones Copy sits on the editor title strip, next to the first lines of the document', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone layout');
  await openRichEditor(page);
  await page.evaluate(text => window.tinymce.get('basic-example').setContent('<p>' + text + '</p>'), TEXT);
  const button = stripCopy(page);
  await expect(button).toBeVisible();
  const box = await page.evaluate(() => {
    const r = el => el.getBoundingClientRect();
    const copy = r(document.querySelector('.rich-editor-strip-copy'));
    const label = r(document.querySelector('label[for="basic-example"]'));
    const frame = r(document.querySelector('.tox-edit-area__iframe'));
    return { copyTop: copy.top, copyBottom: copy.bottom, copyHeight: copy.height, labelTop: label.top, labelBottom: label.bottom, contentTop: frame.top };
  });
  expect(box.copyTop).toBeGreaterThanOrEqual(box.labelTop - 1);
  expect(box.copyBottom).toBeLessThanOrEqual(box.labelBottom + 1);
  expect(box.copyHeight).toBeGreaterThanOrEqual(40);
  // Copy and the first line fit together even when the phone keyboard leaves ~300px of screen.
  expect(box.contentTop - box.copyTop).toBeLessThanOrEqual(150);

  await button.click();
  await expect(page.locator('#appNotifications')).toContainText('Urdu text copied to the clipboard.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(TEXT);
  await expect.poll(() => page.evaluate(() => window.__outcomes)).toContain('copy_completed');
});

test('computers keep a single Copy text, in the Tools card', async ({ page, isMobile }) => {
  test.skip(isMobile, 'computer layout');
  await openRichEditor(page);
  await expect(stripCopy(page)).toBeHidden();
  await expect(page.locator('[data-write-urdu-copy]:visible')).toHaveCount(1);
});

test('the Urdu Rich Editor labels and confirms Copy text in Urdu', async ({ page }) => {
  await openRichEditor(page, '/urdu/urdu-editor.html');
  await page.evaluate(text => window.tinymce.get('basic-example').setContent('<p>' + text + '</p>'), TEXT);
  const button = copyButton(page);
  await expect(button).toContainText('متن کاپی کریں');
  await button.click();
  await expect(page.locator('#appNotifications')).toContainText('اردو متن کلپ بورڈ پر کاپی ہو گیا ہے۔');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(TEXT);
});
