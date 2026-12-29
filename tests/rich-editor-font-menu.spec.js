const { test, expect } = require('@playwright/test');

// The Rich Editor runs TinyMCE 7, which reads its font list from font_family_formats. Until 29 Dec 2026 the page
// only set the TinyMCE 5 name (font_formats), so the font menu offered TinyMCE's default Latin list (Andale Mono,
// Comic Sans MS, Wingdings...) instead of the Urdu fonts the formatting guide promises.

const URDU_FONTS = ['Noto Nastaliq Urdu', 'Noto Naskh Arabic', 'Amiri', 'Lateef', 'Scheherazade New', 'Tajawal', 'Harmattan', 'Katibeh'];

for (const path of ['/urdu-editor.html', '/urdu/urdu-editor.html']) {
  test(`${path} font menu offers the Urdu fonts first and applies the chosen one`, async ({ page }) => {
    await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::\d+)?(?:\/|$))/, route => route.abort());
    await page.route('**/api/events', route => route.fulfill({ status: 202, body: '{}' }));
    // The page loads jQuery from a CDN; the editor's init handler needs a minimal stand-in offline.
    await page.route('**/ajax/libs/jquery/**', route => route.fulfill({
      contentType: 'application/javascript',
      body: 'window.jQuery = window.$ = function () { var api = { find: function () { return api; }, append: function () { return api; }, hide: function () { return api; }, show: function () { return api; }, ready: function (fn) { if (typeof fn === "function") fn(); return api; }, on: function () { return api; } }; return api; };'
    }));
    await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForFunction(() => {
      const editor = window.tinymce && window.tinymce.get('basic-example');
      return Boolean(editor && editor.initialized);
    }, null, { timeout: 15000 });
    await page.evaluate(() => {
      const editor = window.tinymce.get('basic-example');
      editor.setContent('<p>یہ ایک آزمائشی جملہ ہے</p>');
      editor.selection.select(editor.getBody().querySelector('p'));
    });

    const fontButton = page.locator('.tox-tbtn--select').nth(1);
    await fontButton.scrollIntoViewIfNeeded();
    await fontButton.click();
    const labels = (await page.locator('.tox-collection__item-label').allTextContents()).map(label => label.trim());

    expect(labels.slice(0, URDU_FONTS.length)).toEqual(URDU_FONTS);
    expect(labels).not.toContain('Wingdings');
    expect(labels).not.toContain('Comic Sans MS');

    await page.locator('.tox-collection__item-label', { hasText: /^Amiri$/ }).click();
    await expect(fontButton).toHaveAttribute('aria-label', /Amiri$/);
    const family = await page.evaluate(() => {
      const editor = window.tinymce.get('basic-example');
      const node = editor.getBody().querySelector('[style*="font-family"]');
      return node ? node.style.fontFamily : '';
    });
    expect(family).toContain('Amiri');
  });
}
