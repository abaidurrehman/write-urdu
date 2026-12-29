const { test, expect } = require('@playwright/test');

// Text to Speech, Writing Templates, the bill note/closing message and the
// card credit field offer the shared English letters → Urdu switch.
// google_jsapi.js is replaced by a stub that behaves like Google's loader and
// converts "mera " to "میرا " without firing an input event, as Google does.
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
  await page.goto(path, { waitUntil: 'load', timeout: 20000 });
}

async function registeredFieldIds(page, selector) {
  await expect.poll(() => page.evaluate(() => window.__registered.length)).toBeGreaterThan(0);
  return page.evaluate(sel => {
    return Array.from(document.querySelectorAll(sel)).map(field => ({ id: field.id, registered: window.__registered.includes(field.id) }));
  }, selector);
}

for (const { name, path, field } of [
  { name: 'Text to Speech', path: '/tools/urdu-text-to-speech', field: '#ttsText' },
  { name: 'Writing Templates', path: '/urdu-writing-templates', field: '[data-writing-template-editor]' },
  { name: 'Urdu Writing Templates', path: '/urdu/urdu-writing-templates', field: '[data-writing-template-editor]' },
  { name: 'Voice Typing', path: '/tools/urdu-voice-typing', field: '#voiceTranscript' },
  { name: 'Urdu Voice Typing', path: '/urdu/tools/urdu-voice-typing', field: '#voiceTranscript' },
  { name: 'Document Translator', path: '/tools/english-to-urdu-document-translator', field: '#documentUrduResult' }
]) {
  test(`${name} converts English letters in its Urdu box and can switch to direct typing`, async ({ page }) => {
    await openPage(page, path);
    const control = page.locator('[data-input-mode-control]');
    await expect(control).toBeVisible();
    await expect(control).toHaveAttribute('data-input-mode', 'roman');
    const fields = await registeredFieldIds(page, field);
    expect(fields).toHaveLength(1);
    expect(fields[0].registered).toBe(true);

    const box = page.locator(field);
    await box.click();
    await box.press('Control+End');
    await page.keyboard.type(' mera ');
    await expect(box).toHaveValue(/میرا $/);

    await control.locator('[data-input-mode-option="direct"]').click();
    await expect(box).toHaveAttribute('data-input-mode', 'direct');
    expect(await page.evaluate(() => window.__transliterationEnabled)).toBe(false);
    await box.click();
    await box.press('Control+End');
    await page.keyboard.type('mera ');
    await expect(box).toHaveValue(/میرا mera $/);
  });
}

// The OCR page promises the image and its text stay on this device, so its
// switch starts on direct typing; turning conversion on is one tap.
for (const { name, path, field } of [
  { name: 'Urdu OCR', path: '/urdu-ocr', field: '#ocrResult' },
  { name: 'Text Cleaner', path: '/urdu-text-cleaner', field: '#cleanerSource' }
]) test(`${name} box starts on direct typing and converts once switched on`, async ({ page }) => {
  await openPage(page, path);
  const control = page.locator('[data-input-mode-control]');
  await expect(control).toHaveAttribute('data-input-mode', 'direct');
  const fields = await registeredFieldIds(page, field);
  expect(fields).toEqual([{ id: field.slice(1), registered: true }]);
  const box = page.locator(field);
  await box.click();
  await page.keyboard.type('naam ');
  await expect(box).toHaveValue('naam ');

  await control.locator('[data-input-mode-option="roman"]').click();
  await expect(box).toHaveAttribute('data-input-mode', 'roman');
  await box.click();
  await box.press('Control+End');
  await page.keyboard.type('mera ');
  await expect(box).toHaveValue('naam میرا ');
});

// Translators switch which box is Urdu. Only the box that is Urdu right now
// converts; the English box keeps its language and is never converted.
for (const { name, path, direction, urduFirst, englishFirst } of [
  { name: 'Audio translator', path: '/tools/audio-to-text-translator', direction: { select: '#audioLanguage', flip: 'en' }, urduFirst: '#audioTranscript', englishFirst: '#audioTranslation' },
  { name: 'Voice translator', path: '/tools/urdu-english-voice-translator', direction: { select: '#voiceTranslatorDirection', flip: 'en-ur' }, urduFirst: '#voiceTranslatorSource', englishFirst: '#voiceTranslatorResult' }
]) {
  test(`${name} converts only the box that is Urdu, in both directions`, async ({ page }) => {
    await openPage(page, path);
    await registeredFieldIds(page, urduFirst + ', ' + englishFirst);
    const typeAtEnd = async (selector, text) => {
      const box = page.locator(selector);
      await box.click();
      await box.press('Control+End');
      await page.keyboard.type(text);
      return box;
    };

    await expect(await typeAtEnd(urduFirst, 'mera ')).toHaveValue(/میرا $/);
    await expect(await typeAtEnd(englishFirst, 'mera ')).toHaveValue(/mera $/);
    await expect(page.locator(englishFirst)).toHaveAttribute('lang', 'en');
    await expect(page.locator(englishFirst)).toHaveAttribute('dir', 'ltr');

    await page.selectOption(direction.select, direction.flip);
    await expect(page.locator(urduFirst)).toHaveAttribute('lang', 'en');
    await expect(page.locator(englishFirst)).toHaveAttribute('lang', 'ur');
    await page.locator(urduFirst).fill('');
    await page.locator(englishFirst).fill('');
    await expect(await typeAtEnd(urduFirst, 'mera ')).toHaveValue('mera ');
    await expect(await typeAtEnd(englishFirst, 'mera ')).toHaveValue('میرا ');
  });
}

test('Text to Speech counts the converted Urdu word, not the English letters', async ({ page }) => {
  await openPage(page, '/tools/urdu-text-to-speech');
  await registeredFieldIds(page, '#ttsText');
  await page.locator('#ttsText').click();
  await page.keyboard.type('mera ');
  await expect(page.locator('#ttsText')).toHaveValue('میرا ');
  await expect(page.locator('[data-tts-count]')).toHaveText('5');
});

// Speak → correct with English letters → speak again, on one transcript.
test('Voice Typing keeps an English-letter correction between two dictations', async ({ page }) => {
  await page.addInitScript(() => {
    class FakeRecognition {
      start() { window.__recognition = this; queueMicrotask(() => { if (this.onstart) this.onstart(); }); }
      stop() { queueMicrotask(() => { if (this.onend) this.onend(); }); }
      abort() { queueMicrotask(() => { if (this.onend) this.onend(); }); }
      emit(text) { if (this.onresult) this.onresult({ resultIndex: 0, results: [{ 0: { transcript: text }, isFinal: true, length: 1 }] }); }
    }
    window.SpeechRecognition = FakeRecognition;
    window.webkitSpeechRecognition = FakeRecognition;
  });
  await openPage(page, '/tools/urdu-voice-typing');
  await registeredFieldIds(page, '#voiceTranscript');
  const box = page.locator('#voiceTranscript');

  await page.locator('[data-voice-start]').click();
  await page.evaluate(() => window.__recognition.emit('آج موسم اچھا ہے'));
  await page.locator('[data-voice-stop]').click();
  await expect(box).toHaveValue(/آج موسم اچھا ہے/);

  await box.click();
  await box.press('Control+End');
  await page.keyboard.type(' mera ');
  await expect(box).toHaveValue(/آج موسم اچھا ہے میرا $/);

  await page.locator('[data-voice-start]').click();
  await page.evaluate(() => window.__recognition.emit('دل خوش ہے'));
  await page.locator('[data-voice-stop]').click();
  await expect(box).toHaveValue(/آج موسم اچھا ہے میرا\s*دل خوش ہے/);
});

test('bill note and closing message convert with the other bill fields', async ({ page }) => {
  await openPage(page, '/urdu-bill-generator');
  const fields = await registeredFieldIds(page, '[data-field="notes"], [data-preference="closingMessage"]');
  expect(fields).toHaveLength(2);
  expect(fields.every(field => field.registered)).toBe(true);
  await expect(page.locator('[data-preference="closingMessage"]')).toHaveAttribute('data-input-mode', 'roman');
});

test('bill preview shows the converted Urdu word without another key press', async ({ page }) => {
  await openPage(page, '/urdu-bill-generator');
  await registeredFieldIds(page, '[data-field="business.name"]');
  await page.locator('[data-field="business.name"]').fill('');
  await page.locator('[data-field="business.name"]').click();
  await page.keyboard.type('mera ');
  await expect(page.locator('[data-field="business.name"]')).toHaveValue('میرا ');
  await expect(page.locator('[data-bill-preview]')).toContainText('میرا');
  await expect(page.locator('[data-bill-preview]')).not.toContainText('mera');

  await page.locator('[data-preference="closingMessage"]').evaluate(field => { const details = field.closest('details'); if (details) details.open = true; });
  await page.locator('[data-preference="closingMessage"]').click();
  await page.keyboard.type('mera ');
  await expect(page.locator('.bill-closing')).toHaveText('میرا');
});

for (const path of ['/urdu-card-studio', '/urdu-whatsapp-status-maker', '/urdu-instagram-post-maker']) {
  test(`${path} credit field follows the card text switch`, async ({ page }) => {
    await openPage(page, path);
    const fields = await registeredFieldIds(page, '#cardAttribution');
    expect(fields).toEqual([{ id: 'cardAttribution', registered: true }]);
    const control = page.locator('[data-input-mode-control]').first();
    await expect(page.locator('#cardAttribution')).toHaveAttribute('data-input-mode', await control.getAttribute('data-input-mode'));
  });
}
