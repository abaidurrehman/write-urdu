const { test, expect } = require('@playwright/test');

// The Google control converts the last English-letter word a moment after the
// key is released and fires no event. Card Studio's card is driven by `input`
// events, so the text box showed "میرا خیال ہے" while the card (and its
// export) kept "میرا خیال hai". The card must follow the silent swap, from
// the side text box and from the on-canvas editor alike.

const googleTransliterationStub = `
  window.google = {
    load: function () {},
    setOnLoadCallback: function (callback) { callback(); },
    elements: { transliteration: {
      LanguageCode: { ENGLISH: 'en', URDU: 'ur' },
      TransliterationControl: function () {
        this.makeTransliteratable = function (ids) {
          ids.forEach(function (id) {
            var field = document.getElementById(id);
            if (!field) return;
            field.addEventListener('keyup', function (event) {
              if (event.key !== ' ') return;
              setTimeout(function () { field.value = field.value.replace('hai', 'ہے'); }, 120);
            });
          });
        };
        this.enableTransliteration = function () {};
        this.disableTransliteration = function () {};
        this.isTransliterationEnabled = function () { return true; };
      }
    } }
  };`;

async function openStudio(page, path = '/urdu-card-studio') {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
  await page.route('**/google_jsapi.js', route => route.fulfill({ contentType: 'text/javascript', body: googleTransliterationStub }));
  // The one-time Google typing notice is not under test here.
  await page.addInitScript(() => { try { localStorage.setItem('write-urdu:google-typing-notice:v1', 'seen'); } catch (error) { /* storage unavailable */ } });
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.WriteUrduCardStudioApp && window.writeUrduTransliterationControl), null, { timeout: 15000 });
}

const cardText = page => page.evaluate(() => window.WriteUrduCardStudioApp.getState().text.value);

test('the card follows the silently converted last word typed in the text box', async ({ page }) => {
  await openStudio(page);
  const field = page.locator('#cardText');
  await field.click();
  await field.fill('');
  await page.keyboard.type('mera khayal hai ');
  await expect(field).toHaveValue(/ہے $/);
  await expect.poll(() => cardText(page), { timeout: 3000 }).toMatch(/ہے\s*$/);
  expect(await cardText(page)).not.toMatch(/hai/);
});

test('the card follows the silently converted last word typed on the canvas', async ({ page }) => {
  await openStudio(page);
  await page.evaluate(() => window.WriteUrduCardStudioApp.updateObjectText('text', '', { save: false }));
  const editor = page.locator('#cardCanvasEditor');
  await page.evaluate(() => {
    const picker = document.querySelector('[data-card-layout-object]');
    picker.value = 'text';
    picker.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await page.locator('[data-card-object-action="edit"]').first().evaluate(button => button.click());
  await expect(editor).toBeVisible();
  await editor.fill('');
  await editor.focus();
  await page.keyboard.type('mera khayal hai ');
  await expect(editor).toHaveValue(/ہے $/);
  await expect.poll(() => cardText(page), { timeout: 3000 }).toMatch(/ہے\s*$/);
});
