const { test, expect } = require('@playwright/test');

// Typed English letters must come out as clean, ready-to-use Urdu on every
// writer that uses the Google transliteration control:
// - "," ";" "?" become the Urdu marks (the vendored google_jsapi.js ships them
//   as mojibake, repaired by js/input-mode.js);
// - typed digits stay Latin (the control returns Arabic-Indic digits);
// - emails, web addresses and @handles stay exactly as typed.
// The Google service is mocked with fixed answers, so this runs offline.

const NBSP = String.fromCharCode(160);
const WORDS = {
  mera: 'میرا',
  hai: 'ہے',
  milo: 'ملو',
  naam: 'نام',
  '2': '٢',
  '5': '٥',
  '2026': '٢٠٢٦'
};

async function mockProvider(page) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
  // The Rich Editor's TinyMCE setup calls jQuery from a CDN; offline, a tiny
  // stand-in lets the editor initialise.
  await page.route(/ajax\.googleapis\.com\/ajax\/libs\/jquery\//, route => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.jQuery = window.$ = function () { var api = { find: function () { return api; }, append: function () { return api; }, hide: function () { return api; }, show: function () { return api; }, ready: function (fn) { if (typeof fn === "function") fn(); return api; }, on: function () { return api; } }; return api; };'
  }));
  await page.route(/www\.google\.com\/inputtools\/request/, route => {
    const url = route.request().url();
    const callback = decodeURIComponent((url.match(/[?&]cb=([^&]+)/) || [])[1] || '');
    const word = decodeURIComponent((url.match(/[?&]text=([^&]+)/) || [])[1] || '');
    // Unknown words get an obviously wrong answer so a missed protection shows.
    const answer = WORDS[word] || 'غلط';
    return route.fulfill({
      contentType: 'application/javascript',
      body: `${callback}(["SUCCESS",[[${JSON.stringify(word)},[${JSON.stringify(answer)}]]]])`
    });
  });
}

const TYPED = 'mera abc@test.com hai, https://write-urdu.com @ali 2026 milo? hai; ';
const EXPECTED = 'میرا abc@test.com ہے، https://write-urdu.com @ali 2026 ملو؟ ہے؛ ';

async function typeSlowly(page, text) {
  for (const character of text) {
    await page.keyboard.type(character);
    // Let each committed word's (mocked) reply land, like a real typist.
    if (character === ' ') await page.waitForTimeout(150);
  }
}

const FIELD_PAGES = [
  { path: '/', field: '#transliterateTextarea' },
  { path: '/urdu-card-studio', field: '#cardText' },
  { path: '/urdu-card-gallery', field: '#cardGalleryText' }
];

for (const { path, field } of FIELD_PAGES) {
  test(`typed punctuation, digits and addresses come out clean on ${path}`, async ({ page }) => {
    await mockProvider(page);
    await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForFunction(() => Boolean(window.writeUrduTransliterationControl), null, { timeout: 15000 });
    const editor = page.locator(field);
    await editor.click();
    await editor.fill('');
    await typeSlowly(page, TYPED);
    await expect(editor).toHaveValue(EXPECTED, { timeout: 3000 });
  });
}

// A full stop typed after an Urdu word becomes the Urdu full stop (۔). A full
// stop inside a web address or a number stays as typed.
const SENTENCE = 'mera naam hai. milo 2.5 www.dawn.com hai.';
const SENTENCE_EXPECTED = 'میرا نام ہے۔ ملو 2.5 www.dawn.com ہے۔';

for (const { path, field } of FIELD_PAGES) {
  test(`a full stop after Urdu becomes ۔ but addresses and numbers keep theirs on ${path}`, async ({ page }) => {
    await mockProvider(page);
    await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForFunction(() => Boolean(window.writeUrduTransliterationControl), null, { timeout: 15000 });
    const editor = page.locator(field);
    await editor.click();
    await editor.fill('');
    await typeSlowly(page, SENTENCE);
    await page.waitForTimeout(400);
    await expect(editor).toHaveValue(SENTENCE_EXPECTED, { timeout: 3000 });
  });
}

test('a full stop after Urdu becomes ۔ in the Rich Editor', async ({ page }) => {
  await mockProvider(page);
  await page.goto('/urdu-editor', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => Boolean(window.writeUrduTransliterationControl), null, { timeout: 15000 });
  const body = page.frameLocator('iframe.tox-edit-area__iframe').first().locator('body');
  await body.click();
  await typeSlowly(page, SENTENCE);
  await expect.poll(async () => (await body.innerText()).split(NBSP).join(' ').trim(), { timeout: 3000 }).toBe(SENTENCE_EXPECTED);
});

test('direct Urdu typing keeps a typed full stop exactly as typed', async ({ page }) => {
  await mockProvider(page);
  await page.addInitScript(() => { try { localStorage.setItem('write-urdu:input-mode:v1:basic', 'direct'); } catch (error) { /* storage unavailable */ } });
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => Boolean(window.writeUrduTransliterationControl), null, { timeout: 15000 });
  const editor = page.locator('#transliterateTextarea');
  await editor.click();
  await editor.fill('');
  await page.keyboard.type('میرا نام ہے.');
  await page.waitForTimeout(400);
  await expect(editor).toHaveValue('میرا نام ہے.');
});

test('typed punctuation, digits and addresses come out clean in the Rich Editor', async ({ page }) => {
  await mockProvider(page);
  await page.goto('/urdu-editor', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => Boolean(window.writeUrduTransliterationControl), null, { timeout: 15000 });
  const body = page.frameLocator('iframe.tox-edit-area__iframe').first().locator('body');
  await body.click();
  await typeSlowly(page, TYPED);
  await expect.poll(async () => (await body.innerText()).split(NBSP).join(' '), { timeout: 3000 }).toBe(EXPECTED);
});
