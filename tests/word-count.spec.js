const { test, expect } = require('@playwright/test');

// The daily word count adds up Urdu words a person adds (typed, spoken or
// pasted) and sends only those three numbers when the page is hidden or closed.
// sendBeacon is replaced by a recorder so the test can read what would be sent.
const BEACON_RECORDER = `
window.__beacons = [];
navigator.sendBeacon = function (url, body) {
  var record = function (text) { window.__beacons.push({ url: String(url), body: JSON.parse(text) }); };
  if (body && typeof body.text === 'function') body.text().then(record);
  else record(String(body));
  return true;
};`;

const GOOGLE_STUB = `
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
          var field = document.getElementById(id);
          if (!field) return;
          field.addEventListener('keyup', function () {
            if (window.__transliterationEnabled && /mera $/.test(field.value)) field.value = field.value.replace(/mera $/, 'میرا ');
          });
        });
      };
    }
  } }
};`;

async function openPage(page, path) {
  await page.addInitScript(BEACON_RECORDER);
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::\d+)?(?:\/|$))/, route => route.abort());
  await page.route(/\/google_jsapi\.js$/, route => route.fulfill({ contentType: 'application/javascript', body: GOOGLE_STUB }));
  await page.goto(path, { waitUntil: 'load', timeout: 20000 });
  await expect.poll(() => page.evaluate(() => Boolean(window.WriteUrduWordCount))).toBe(true);
}

async function sentWordEvents(page) {
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.waitForTimeout(100);
  return page.evaluate(() => window.__beacons
    .filter(beacon => /\/api\/events$/.test(beacon.url))
    .flatMap(beacon => beacon.body.events)
    .filter(event => event.event_name === 'words_added'));
}

test('typed Urdu words are counted for the tool and sent as numbers only', async ({ page }) => {
  await openPage(page, '/tools/urdu-text-to-speech');
  const box = page.locator('#ttsText');
  await box.fill('');
  await box.click();
  await page.keyboard.type('میرا نام علی ہے ');
  await page.waitForTimeout(400);

  const events = await sentWordEvents(page);
  expect(events).toHaveLength(1);
  expect(events[0]).toMatchObject({ tool: 'text_to_speech', words_typed: 4, words_voice: 0, words_pasted: 0, locale: 'en' });
  expect(JSON.stringify(events[0])).not.toContain('میرا');
});

test('English letters converted to Urdu count as typed words', async ({ page }) => {
  await openPage(page, '/tools/urdu-text-to-speech');
  const box = page.locator('#ttsText');
  await box.fill('');
  await box.click();
  await page.keyboard.type('mera ');
  await expect(box).toHaveValue('میرا ');
  await page.waitForTimeout(1000);

  const events = await sentWordEvents(page);
  expect(events).toHaveLength(1);
  expect(events[0].words_typed).toBe(1);
});

test('text already in the box, samples and tool results are not counted', async ({ page }) => {
  await openPage(page, '/tools/urdu-text-to-speech');
  await page.evaluate(() => {
    const box = document.querySelector('#ttsText');
    box.value = 'یہ پہلے سے لکھا ہوا متن ہے';
    box.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('#ttsText').click();
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const box = document.querySelector('#ttsText');
    box.value += ' اور نمونہ';
    box.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(400);

  expect(await page.evaluate(() => window.WriteUrduWordCount.totals())).toEqual({ typed: 0, voice: 0, pasted: 0 });
  expect(await sentWordEvents(page)).toHaveLength(0);
});

test('spoken Urdu is counted as voice words', async ({ page }) => {
  await openPage(page, '/tools/urdu-voice-typing');
  await page.locator('#voiceTranscript').click();
  await page.evaluate(() => {
    const box = document.querySelector('#voiceTranscript');
    document.dispatchEvent(new CustomEvent('write-urdu:voice-text'));
    box.value += 'آج موسم اچھا ہے';
    box.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(400);

  const events = await sentWordEvents(page);
  expect(events).toHaveLength(1);
  expect(events[0]).toMatchObject({ tool: 'voice_typing', words_voice: 4, words_typed: 0 });
});

test('pasted Urdu is counted as pasted words', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Clipboard permissions are Chromium-only here.');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openPage(page, '/tools/urdu-text-to-speech');
  const box = page.locator('#ttsText');
  await box.fill('');
  await box.click();
  await page.evaluate(() => navigator.clipboard.writeText('دو لفظ'));
  await page.keyboard.press('Control+V');
  await expect(box).toHaveValue('دو لفظ');
  await page.waitForTimeout(400);

  const events = await sentWordEvents(page);
  expect(events).toHaveLength(1);
  expect(events[0]).toMatchObject({ words_pasted: 2, words_typed: 0 });
});

test('the Urdu locale reports the same tool with the ur locale', async ({ page }) => {
  await openPage(page, '/urdu/tools/urdu-voice-typing');
  await page.locator('#voiceTranscript').click();
  await page.keyboard.type('ایک دو ');
  await page.waitForTimeout(400);

  const events = await sentWordEvents(page);
  expect(events).toHaveLength(1);
  expect(events[0]).toMatchObject({ tool: 'voice_typing', locale: 'ur', route: '/tools/urdu-voice-typing', words_typed: 2 });
});

test('nothing is sent when no words were added', async ({ page }) => {
  await openPage(page, '/');
  expect(await sentWordEvents(page)).toHaveLength(0);
});

test('on-screen Urdu Keyboard keys count as typed words', async ({ page }) => {
  await openPage(page, '/urdu-keyboard');
  await page.locator('#write').click();
  for (const key of ['ت', 'ج', ' ', 'د', 'خ', ' ']) {
    if (key === ' ') await page.keyboard.press('Space');
    else await page.locator(`#key1 input[value="${key}"]`).first().click();
  }
  await expect(page.locator('#write')).toHaveValue('تج دخ ');
  await page.waitForTimeout(400);

  const events = await sentWordEvents(page);
  expect(events).toHaveLength(1);
  expect(events[0]).toMatchObject({ tool: 'urdu_keyboard', words_typed: 2 });
});

test('letting go of Ctrl or pressing Ctrl+Z is not writing, even when an editor restores text itself', async ({ page }) => {
  await openPage(page, '/tools/urdu-text-to-speech');
  const box = page.locator('#ttsText');
  await box.fill('');
  await box.click();
  await page.keyboard.type('ایک دو ');
  // Wait past the two-second typing window so only the Ctrl presses are near the restores.
  await page.waitForTimeout(2500);
  const restore = () => page.evaluate(() => {
    const field = document.querySelector('#ttsText');
    field.value += 'تین چار پانچ ';
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  // Rich editors handle undo themselves: the key is pressed, then the text comes back by script.
  await page.keyboard.down('Control');
  await page.keyboard.up('Control');
  await restore();
  await page.waitForTimeout(2500);
  await page.keyboard.down('Control');
  await page.keyboard.press('z');
  await page.keyboard.up('Control');
  await restore();
  await page.waitForTimeout(1000);

  const events = await sentWordEvents(page);
  expect(events).toHaveLength(1);
  expect(events[0].words_typed).toBe(2);
});

test('a large jump right after a key press is not counted as typing', async ({ page }) => {
  await openPage(page, '/tools/urdu-text-to-speech');
  const box = page.locator('#ttsText');
  await box.fill('');
  await box.click();
  await page.keyboard.type('ایک ');
  await page.evaluate(() => {
    const field = document.querySelector('#ttsText');
    field.value += Array.from({ length: 50 }, () => 'لفظ').join(' ') + ' ';
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(1000);

  expect((await page.evaluate(() => window.WriteUrduWordCount.totals())).typed).toBeLessThanOrEqual(1);
});
