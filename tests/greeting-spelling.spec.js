const { test, expect } = require('@playwright/test');

// F-6 (docs/audits/product-pulse-7d-2026-11-14): word-by-word conversion in the
// Basic Writer must show common greetings with their correct spelling, keep the
// caret where the writer is typing, and leave directly typed Urdu alone.

// Real per-word provider outputs recorded on 2026-11-15.
const PROVIDER = {
  assalam: 'اسسلام', o: 'و', alaikum: 'علیکم', inshallah: 'انشاللہ',
  jumma: 'جمّ', mubarak: 'مبارک', kal: 'کل', milenge: 'ملینگے',
  // Common names, recorded 2026-12-13 (approved list).
  ali: 'الی', hassan: 'حسسان', hussain: 'حسسیں', abdullah: 'عبدللہ', zeeshan: 'زیشن', abbas: 'ابباس',
  // Outputs that are real words or other names: must stay as Google gives them.
  irshad: 'ارشاد', voice: 'وائس', eisha: 'ایشا', sara: 'سارا', aur: 'اور'
};

async function openWriter(page) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:\d+)/, route => route.abort());
  await page.route(/www\.google\.com\/inputtools\/request/, route => {
    const url = route.request().url();
    const callback = decodeURIComponent((url.match(/[?&]cb=([^&]+)/) || [])[1] || '');
    const word = decodeURIComponent((url.match(/[?&]text=([^&]+)/) || [])[1] || '');
    return route.fulfill({
      contentType: 'application/javascript',
      body: `${callback}(["SUCCESS",[[${JSON.stringify(word)},[${JSON.stringify(PROVIDER[word] || word)}]]]])`
    });
  });
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => Boolean(window.writeUrduTransliterationReady), null, { timeout: 15000 });
  const editor = page.locator('#transliterateTextarea');
  await editor.click();
  return editor;
}

async function typeWords(page, editor, words) {
  for (const word of words) {
    const before = await editor.inputValue();
    await page.keyboard.type(word + ' ');
    // Wait for this word's conversion before typing the next one.
    await expect.poll(() => editor.inputValue()).not.toBe(before + word + ' ');
  }
}

test('typed greetings come out correctly spelled and the caret stays at the end', async ({ page }) => {
  const editor = await openWriter(page);
  await typeWords(page, editor, ['assalam', 'o', 'alaikum']);
  await expect(editor).toHaveValue('السلام علیکم ');
  await typeWords(page, editor, ['inshallah', 'kal', 'milenge']);
  await expect(editor).toHaveValue('السلام علیکم انشاءاللہ کل ملینگے ');
  await typeWords(page, editor, ['jumma', 'mubarak']);
  await expect(editor).toHaveValue('السلام علیکم انشاءاللہ کل ملینگے جمعہ مبارک ');
  const caret = await editor.evaluate(node => [node.selectionStart, node.selectionEnd, node.value.length]);
  expect(caret[0]).toBe(caret[2]);
  expect(caret[1]).toBe(caret[2]);
});

test('common names come out correctly spelled', async ({ page }) => {
  const editor = await openWriter(page);
  await typeWords(page, editor, ['ali', 'aur', 'hassan', 'aur', 'hussain']);
  await expect(editor).toHaveValue('علی اور حسن اور حسین ');
  await typeWords(page, editor, ['abdullah', 'zeeshan', 'abbas']);
  await expect(editor).toHaveValue('علی اور حسن اور حسین عبداللہ ذیشان عباس ');
});

test('words that share a spelling with other words or names are left as Google gives them', async ({ page }) => {
  const editor = await openWriter(page);
  await typeWords(page, editor, ['irshad', 'voice', 'eisha', 'sara']);
  await page.waitForTimeout(400);
  await expect(editor).toHaveValue('ارشاد وائس ایشا سارا ');
});

// The Card Gallery is where Jumma and Eid cards start. Its text box had no
// correction, so cards read "جمّ مبارک الی" (live, 15 Dec 2026).
test('greetings and names typed in the Card Gallery are corrected on the cards', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:\d+)/, route => route.abort());
  await page.route(/www\.google\.com\/inputtools\/request/, route => {
    const url = route.request().url();
    const callback = decodeURIComponent((url.match(/[?&]cb=([^&]+)/) || [])[1] || '');
    const word = decodeURIComponent((url.match(/[?&]text=([^&]+)/) || [])[1] || '');
    return route.fulfill({ contentType: 'application/javascript', body: `${callback}(["SUCCESS",[[${JSON.stringify(word)},[${JSON.stringify(PROVIDER[word] || word)}]]]])` });
  });
  await page.addInitScript(() => { try { localStorage.setItem('write-urdu:google-typing-notice:v1', 'seen'); } catch (error) { /* storage unavailable */ } });
  await page.goto('/urdu-card-gallery', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => Boolean(window.writeUrduTransliterationControl), null, { timeout: 15000 });
  const input = page.locator('[data-card-gallery-input]');
  await input.click();
  await input.fill('');
  await typeWords(page, input, ['jumma', 'mubarak', 'ali']);
  await expect(input).toHaveValue('جمعہ مبارک علی ');
  await expect(page.locator('[data-card-gallery-preview]').first().locator('.card-gallery-preview-text')).toHaveText('جمعہ مبارک علی');
});

// The Rich Editor writes inside a TinyMCE iframe and had no live correction:
// "jumma mubarak ali" stayed "جمّ مبارک الی" (live, 15 Dec 2026).
test('greetings and names typed in the Rich Editor are corrected and typing carries on at the end', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:\d+)/, route => route.abort());
  // TinyMCE's setup calls jQuery from a CDN; offline, a tiny stand-in lets it initialise.
  await page.route(/ajax\.googleapis\.com\/ajax\/libs\/jquery\//, route => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.jQuery = window.$ = function () { var api = { find: function () { return api; }, append: function () { return api; }, hide: function () { return api; }, show: function () { return api; }, ready: function (fn) { if (typeof fn === "function") fn(); return api; }, on: function () { return api; } }; return api; };'
  }));
  await page.route(/www\.google\.com\/inputtools\/request/, route => {
    const url = route.request().url();
    const callback = decodeURIComponent((url.match(/[?&]cb=([^&]+)/) || [])[1] || '');
    const word = decodeURIComponent((url.match(/[?&]text=([^&]+)/) || [])[1] || '');
    return route.fulfill({ contentType: 'application/javascript', body: `${callback}(["SUCCESS",[[${JSON.stringify(word)},[${JSON.stringify(PROVIDER[word] || word)}]]]])` });
  });
  await page.addInitScript(() => { try { localStorage.setItem('write-urdu:google-typing-notice:v1', 'seen'); } catch (error) { /* storage unavailable */ } });
  await page.goto('/urdu-editor', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => Boolean(window.writeUrduTransliterationControl), null, { timeout: 15000 });
  const body = page.frameLocator('iframe.tox-edit-area__iframe').first().locator('body');
  await body.click();
  const text = async () => (await body.innerText()).split(String.fromCharCode(160)).join(' ').trim();
  for (const character of 'jumma mubarak ali inshallah ') {
    await page.keyboard.type(character);
    if (character === ' ') await page.waitForTimeout(300);
  }
  await expect.poll(text, { timeout: 3000 }).toBe('جمعہ مبارک علی انشاءاللہ');
  // The caret stays at the end: the next word lands after the corrected ones.
  for (const character of 'kal ') {
    await page.keyboard.type(character);
    if (character === ' ') await page.waitForTimeout(300);
  }
  await expect.poll(text, { timeout: 3000 }).toBe('جمعہ مبارک علی انشاءاللہ کل');
});

test('directly typed Urdu is never rewritten', async ({ page }) => {
  const editor = await openWriter(page);
  await page.locator('[data-input-mode-option="direct"]').first().click();
  await editor.click();
  await page.keyboard.insertText('اسسلام و علیکم ');
  await page.waitForTimeout(400);
  await expect(editor).toHaveValue('اسسلام و علیکم ');
});
