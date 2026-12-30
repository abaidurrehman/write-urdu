const { test, expect } = require('@playwright/test');

// The Urdu Keyboard page offers the same English letters → Urdu switch as the other tools. It starts in direct
// typing, so the physical and on-screen keyboards behave exactly as before unless the writer picks English letters,
// and Speak Urdu sits in the same card instead of a separate voice-only card.
// google_jsapi.js is replaced by a stub that converts "mera " to "میرا " without an input event, as Google does.
const GOOGLE_STUB = `
window.__registered = [];
window.__transliterationEnabled = true;
window.google = {
  load: function (name, version, options) { if (options && options.callback) setTimeout(options.callback, 0); },
  setOnLoadCallback: function (callback) {
    if (document.readyState === 'complete') return;
    window.addEventListener('load', callback);
  },
  elements: { transliteration: {
    LanguageCode: { ENGLISH: 'en', URDU: 'ur' },
    TransliterationControl: function () {
      this.enableTransliteration = function () { window.__transliterationEnabled = true; };
      this.disableTransliteration = function () { window.__transliterationEnabled = false; };
      this.makeTransliteratable = function (ids) {
        ids.forEach(function (id) {
          window.__registered.push(id);
          var field = document.getElementById(id);
          field.setAttribute('dir', 'rtl'); // Google marks every registered box right-to-left
          field.addEventListener('keyup', function () {
            if (window.__transliterationEnabled && /mera $/.test(field.value)) field.value = field.value.replace(/mera $/, 'میرا ');
          });
        });
      };
    }
  } }
};`;

async function openPage(page, path) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::\d+)?(?:\/|$))/, route => route.abort());
  await page.route(/\/google_jsapi\.js$/, route => route.fulfill({ contentType: 'application/javascript', body: GOOGLE_STUB }));
  await page.route('**/api/events', route => route.fulfill({ status: 202, body: '{}' }));
  await page.goto(path, { waitUntil: 'load', timeout: 20000 });
  await expect.poll(() => page.evaluate(() => window.__registered.length)).toBeGreaterThan(0);
}

for (const { path, roman, direct } of [
  { path: '/urdu-keyboard', roman: 'English letters → Urdu', direct: 'Type Urdu directly' },
  { path: '/urdu/urdu-keyboard', roman: 'انگریزی حروف → اردو', direct: 'اردو یا انگریزی براہِ راست لکھیں' }
]) {
  test(`${path} starts in direct typing with English letters and Speak Urdu in one card`, async ({ page }) => {
    await openPage(page, path);
    const card = page.locator('[data-input-mode-control]');
    await expect(card).toHaveAttribute('data-input-mode', 'direct');
    await expect(card.locator('[data-input-mode-option="roman"]')).toHaveText(roman);
    await expect(card.locator('[data-input-mode-option="direct"]')).toHaveText(direct);
    await expect(card.locator('[data-wu-voice-method]')).toBeVisible();
    await expect(page.locator('[data-wu-voice-widget]')).toHaveCount(0);
    // Direct is this page's normal setting, so there is no "conversion is off" warning.
    await expect(card.locator('[data-input-mode-alert]')).toBeHidden();
    expect(await page.evaluate(() => window.__registered)).toContain('write');

    const box = page.locator('#write');
    await box.click();
    await page.keyboard.type('mera ');
    await page.waitForTimeout(300);
    await expect(box).toHaveValue('mera ');
  });

  test(`${path} converts English letters after switching, keeps the on-screen keys, and switches back`, async ({ page }) => {
    await openPage(page, path);
    const card = page.locator('[data-input-mode-control]');
    const box = page.locator('#write');
    await card.locator('[data-input-mode-option="roman"]').click();
    await box.click();
    await page.keyboard.type('mera ');
    await expect(box).toHaveValue('میرا ');
    await expect(box).toHaveAttribute('dir', 'rtl');

    await page.locator('#key1 input[value="ت"]').first().click();
    await expect(box).toHaveValue('میرا ت');

    await card.locator('[data-input-mode-option="direct"]').click();
    await box.click();
    await page.keyboard.press('End');
    await page.keyboard.type(' mera ');
    await page.waitForTimeout(300);
    await expect(box).toHaveValue('میرا ت mera ');

    await page.reload({ waitUntil: 'load' });
    await expect(page.locator('[data-input-mode-control]')).toHaveAttribute('data-input-mode', 'direct');
  });
}

test('the OCR box, which also starts in direct typing, shows no "conversion is off" warning', async ({ page }) => {
  await openPage(page, '/urdu-ocr');
  const card = page.locator('[data-input-mode-control]');
  await expect(card).toHaveAttribute('data-input-mode', 'direct');
  await expect(card.locator('[data-input-mode-alert]')).toBeHidden();
});
