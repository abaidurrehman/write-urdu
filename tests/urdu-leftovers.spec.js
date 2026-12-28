const { test, expect } = require('@playwright/test');

// Last English left on the Urdu Card Studio and Rich Editor after the
// 2026-12-27 Urdu pages sweep: the Card Studio screen-reader caption, the
// Rich Editor toolbar labels (TinyMCE) and the font-load error notice.

const FONT_ERROR = 'The selected Urdu font could not be loaded in the editor. Your text has not been changed.';
const TOOLBAR_ENGLISH = ['Undo', 'Redo', 'Bold', 'Italic', 'Align left', 'Align center', 'Align right', 'Justify', 'Bullet list', 'Numbered list', 'Decrease indent', 'Increase indent', 'Clear formatting', 'Help'];

async function open(page, path) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
  await page.route(/\/api\/(events|me)/, route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"available":true,"authenticated":false}' }));
  await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 15000 });
}

// The toolbar finishes drawing only once its web fonts load, which these
// offline tests block, so read labels through TinyMCE's own translator (the
// same call the toolbar uses). The live check confirms the drawn toolbar.
async function toolbarLabels(page) {
  await page.waitForFunction(() => {
    const editor = window.tinymce && window.tinymce.get('basic-example');
    return Boolean(editor && editor.initialized);
  }, null, { timeout: 20000 });
  return page.evaluate(english => {
    const editor = window.tinymce.get('basic-example');
    return english.map(key => editor.translate(key)).concat([editor.translate(['Block {0}', editor.translate('Paragraph')])]);
  }, TOOLBAR_ENGLISH);
}

test('Urdu Card Studio preview caption is in Urdu', async ({ page }) => {
  await open(page, '/urdu/urdu-card-studio.html');
  const caption = await page.locator('#cardPreviewTitle').textContent();
  expect(caption).not.toContain('Preview of your Urdu card');
  expect(caption).toContain('آپ کے اردو کارڈ کا پیش منظر');
});

test('Urdu Rich Editor toolbar is labelled in Urdu', async ({ page }) => {
  await open(page, '/urdu/urdu-editor.html');
  const labels = await toolbarLabels(page);
  for (const english of TOOLBAR_ENGLISH) expect(labels, english).not.toContain(english);
  expect(labels).toContain('موٹا');
  expect(labels).toContain('واپس کریں');
  expect(labels.some(label => /^انداز /.test(label))).toBe(true);
});

test('English Rich Editor toolbar stays in English', async ({ page }) => {
  await open(page, '/urdu-editor.html');
  const labels = await toolbarLabels(page);
  expect(labels).toContain('Bold');
  expect(labels).toContain('Undo');
  expect(labels).not.toContain('موٹا');
});

for (const [path, expected] of [['/urdu/urdu-editor.html', 'منتخب اردو فونٹ ایڈیٹر میں لوڈ نہیں ہو سکا۔ آپ کا متن تبدیل نہیں ہوا۔'], ['/urdu-editor.html', FONT_ERROR]]) {
  test(`font-load error notice speaks the page language on ${path}`, async ({ page }) => {
    await open(page, path);
    await page.waitForFunction(() => window.WriteUrduFontTinyMceAdapter && window.WriteUrduFontRegistry && window.WriteUrduLocale, null, { timeout: 20000 });
    const message = await page.evaluate(async () => {
      let shown = null;
      window.WriteUrduUI = Object.assign({}, window.WriteUrduUI, { notify: (text) => { shown = text; } });
      // The real registry is frozen; the adapter reads it on each call, so a
      // stand-in that fails to load is enough to raise the notice.
      const real = window.WriteUrduFontRegistry;
      window.WriteUrduFontRegistry = {
        get: () => ({ id: 'test-font', licenseStatus: 'approved-web', capabilities: ['editor'], defaultWeight: 400 }),
        createLoader: () => ({ load: () => Promise.resolve({ ok: false, code: 'font-load-failed' }) })
      };
      try { await window.WriteUrduFontTinyMceAdapter.loadFont({ getDoc: () => document }, 'test-font'); }
      finally { window.WriteUrduFontRegistry = real; }
      return shown;
    });
    expect(message).toBe(expected);
  });
}

test('Urdu Rich Editor loads its helper scripts without failed requests', async ({ page }) => {
  const failed = [];
  page.on('response', response => { if (response.status() >= 400 && /127\.0\.0\.1/.test(response.url()) && !/\/api\//.test(response.url())) failed.push(response.status() + ' ' + response.url()); });
  await open(page, '/urdu/urdu-editor.html');
  await page.waitForFunction(() => window.WriteUrduWorkspaceRegistry && window.WriteUrduWorkspaceHandoff && window.WriteUrduCoreContinuity, null, { timeout: 20000 });
  await page.waitForFunction(() => window.tinymce && window.tinymce.get('basic-example') && window.tinymce.get('basic-example').initialized, null, { timeout: 20000 });
  await page.waitForTimeout(1500);
  expect(failed).toEqual([]);
  const resize = await page.evaluate(() => window.tinymce.get('basic-example').translate('Press the Up and Down arrow keys to resize the editor.'));
  expect(resize).toBe('ایڈیٹر کا سائز بدلنے کے لیے اوپر اور نیچے والے تیر کے بٹن دبائیں۔');
});
