const { test, expect } = require('@playwright/test');

const blockExternalServices = page => page.route(/^https?:\/\/(?!127\.0\.0\.1:8765)/, route => route.abort());

async function installRecognitionStub(page) {
  await page.addInitScript(() => {
    class FakeRecognition {
      constructor() {
        window.__writerVoiceConstructCount = (window.__writerVoiceConstructCount || 0) + 1;
        window.__writerVoiceRecognition = this;
      }

      start() {
        window.__writerVoiceStartCount = (window.__writerVoiceStartCount || 0) + 1;
        queueMicrotask(() => {
          if (this.onstart) this.onstart();
          if (this.onaudiostart) this.onaudiostart();
        });
      }

      stop() { queueMicrotask(() => { if (this.onend) this.onend(); }); }
      abort() { queueMicrotask(() => { if (this.onend) this.onend(); }); }
      emit(text, isFinal) {
        const result = { 0: { transcript: text }, isFinal: Boolean(isFinal), length: 1 };
        if (this.onresult) this.onresult({ resultIndex: 0, results: [result] });
      }
    }

    window.SpeechRecognition = FakeRecognition;
    window.webkitSpeechRecognition = FakeRecognition;
    window.__writerVoiceConstructCount = 0;
    window.__writerVoiceStartCount = 0;
  });
}

test('Urdu Keyboard voice shares the same writing target as the on-screen keys', async ({ page }) => {
  await installRecognitionStub(page);
  await blockExternalServices(page);
  await page.goto('/urdu-keyboard.html', { waitUntil: 'commit', timeout: 15000 });

  const editor = page.locator('#write');
  const method = page.locator('[data-wu-voice-method]');
  const panel = page.locator('[data-wu-voice-panel]');
  const start = page.locator('[data-wu-voice-start]');
  const stop = page.locator('[data-wu-voice-stop]');
  const status = page.locator('[data-wu-voice-status]');

  await expect(method).toBeEnabled({ timeout: 10000 });
  expect(await page.evaluate(() => window.__writerVoiceConstructCount)).toBe(0);

  await page.locator('#sater1 input[value="ا"]').click();
  await expect(editor).toHaveValue('ا');

  await method.click();
  await expect(panel).toBeVisible();
  await start.click();
  await expect(status).toHaveText('Listening…');
  await page.evaluate(() => window.__writerVoiceRecognition.emit('بولا ہوا متن', true));
  await expect(editor).toHaveValue('ا بولا ہوا متن');
  await stop.click();
  await expect(status).toHaveText('Text added / stopped');

  await page.locator('#sater1 input[value="ب"]').click();
  await expect(editor).toHaveValue('ا بولا ہوا متنب');
});

// Production Nov-Dec 2026: most voice network errors came mid-dictation, and
// the writer had to press Start again. A drop after new text reconnects once.
test('a connection drop during dictation reconnects by itself and keeps the text', async ({ page }) => {
  await installRecognitionStub(page);
  await blockExternalServices(page);
  await page.goto('/urdu-keyboard.html', { waitUntil: 'commit', timeout: 15000 });

  const editor = page.locator('#write');
  const status = page.locator('[data-wu-voice-status]');
  const stop = page.locator('[data-wu-voice-stop]');
  await expect(page.locator('[data-wu-voice-method]')).toBeEnabled({ timeout: 10000 });
  await page.locator('[data-wu-voice-method]').click();
  await page.locator('[data-wu-voice-start]').click();
  await expect(status).toHaveText('Listening…');
  await page.evaluate(() => window.__writerVoiceRecognition.emit('پہلا جملہ', true));
  await expect(editor).toHaveValue('پہلا جملہ');

  await page.evaluate(() => {
    const recognition = window.__writerVoiceRecognition;
    recognition.onerror({ error: 'network' });
    recognition.onend();
  });
  await expect(status).toHaveText('Reconnecting…');
  await expect(page.locator('[data-wu-voice-panel]')).toContainText('Your text is kept');
  await expect(stop).toBeVisible();
  await expect(status).toHaveText('Listening…', { timeout: 4000 });
  expect(await page.evaluate(() => window.__writerVoiceStartCount)).toBe(2);
  await page.evaluate(() => window.__writerVoiceRecognition.emit('دوسرا جملہ', true));
  await expect(editor).toHaveValue('پہلا جملہ دوسرا جملہ');

  // A reconnect that fails before new text stops and says so, without blaming the browser.
  await page.evaluate(() => { const r = window.__writerVoiceRecognition; r.onerror({ error: 'network' }); r.onend(); });
  await expect(status).toHaveText('Listening…', { timeout: 4000 });
  await page.evaluate(() => { const r = window.__writerVoiceRecognition; r.onerror({ error: 'network' }); r.onend(); });
  await expect(page.locator('[data-wu-voice-start]')).toBeVisible();
  await expect(page.locator('[data-wu-voice-panel]')).toContainText('lost its connection');
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => window.__writerVoiceStartCount)).toBe(3);
  await expect(editor).toHaveValue('پہلا جملہ دوسرا جملہ');
});

test('unsupported Urdu Keyboard voice leaves direct typing and on-screen keys available', async ({ page }) => {
  await page.addInitScript(() => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
  });
  await blockExternalServices(page);
  await page.goto('/urdu-keyboard.html', { waitUntil: 'commit', timeout: 15000 });

  const method = page.locator('[data-wu-voice-method]');
  await expect(method).toBeDisabled({ timeout: 10000 });
  await page.locator('#sater1 input[value="ا"]').click();
  await expect(page.locator('#write')).toHaveValue('ا');
});

test('Rich Editor voice inserts into the real TinyMCE document at the current selection', async ({ page }) => {
  await installRecognitionStub(page);
  await blockExternalServices(page);
  await page.goto('/urdu-editor.html', { waitUntil: 'commit', timeout: 15000 });

  const frameBody = page.frameLocator('#basic-example_ifr').locator('body');
  await expect(frameBody).toBeVisible({ timeout: 20000 });
  await frameBody.fill('السلام علیکم');

  const method = page.locator('[data-wu-voice-method]');
  await expect(method).toBeEnabled({ timeout: 20000 });
  await method.click();
  const panel = page.locator('[data-wu-voice-panel]');
  await expect(panel).toBeVisible();
  const start = page.locator('[data-wu-voice-start]');
  const stop = page.locator('[data-wu-voice-stop]');
  const status = page.locator('[data-wu-voice-status]');

  await frameBody.press('End');
  await start.click();
  await expect(status).toHaveText('Listening…');
  await page.evaluate(() => window.__writerVoiceRecognition.emit(' خوش آمدید', true));
  await expect(frameBody).toContainText('السلام علیکم خوش آمدید');
  await stop.click();
  await expect(status).toHaveText('Text added / stopped');

  // Selection replacement: select the whole document via the editor's own
  // selection API, then commit a voice replacement and confirm it replaces
  // the selection rather than appending.
  await page.evaluate(() => {
    var editor = window.tinymce.get('basic-example');
    editor.selection.select(editor.getBody(), true);
  });
  await expect(panel).toBeVisible();
  await start.click();
  await page.evaluate(() => window.__writerVoiceRecognition.emit('بہت شکریہ', true));
  await expect(frameBody).toContainText('بہت شکریہ');
  await expect(frameBody).not.toContainText('السلام علیکم');
  await stop.click();

  // Manual typed correction after voice must survive, and a second voice
  // segment must still land in the shared document afterwards.
  await frameBody.press('End');
  await page.keyboard.type(' یہ دستی تصحیح ہے۔');
  await expect(frameBody).toContainText('یہ دستی تصحیح ہے۔');

  await expect(panel).toBeVisible();
  await start.click();
  await page.evaluate(() => window.__writerVoiceRecognition.emit(' آخری فقرہ۔', true));
  await expect(frameBody).toContainText('آخری فقرہ۔');
  expect(await page.evaluate(() => window.__writerVoiceStartCount)).toBe(3);
});

// Speech services send the first phrase of each session without a leading
// space, so after a restart or reconnect the Rich Editor glued it to the
// previous word ("جملہدوسرا", live 18 Dec 2026). Basic and Keyboard space it.
test('Rich Editor voice keeps a space between phrases and before following text', async ({ page }) => {
  await installRecognitionStub(page);
  await blockExternalServices(page);
  await page.goto('/urdu-editor.html', { waitUntil: 'commit', timeout: 15000 });

  const frameBody = page.frameLocator('#basic-example_ifr').locator('body');
  await expect(frameBody).toBeVisible({ timeout: 20000 });
  await frameBody.fill('السلام علیکم');
  const text = async () => (await frameBody.innerText()).split(String.fromCharCode(160)).join(' ').trim();

  await expect(page.locator('[data-wu-voice-method]')).toBeEnabled({ timeout: 20000 });
  await page.locator('[data-wu-voice-method]').click();
  await frameBody.press('End');
  await page.locator('[data-wu-voice-start]').click();
  await expect(page.locator('[data-wu-voice-status]')).toHaveText('Listening…');
  await page.evaluate(() => window.__writerVoiceRecognition.emit('خوش آمدید', true));
  await expect.poll(text).toBe('السلام علیکم خوش آمدید');
  await page.evaluate(() => window.__writerVoiceRecognition.emit('بہت شکریہ', true));
  await expect.poll(text).toBe('السلام علیکم خوش آمدید بہت شکریہ');
  // Closing punctuation attaches to the word before it.
  await page.evaluate(() => window.__writerVoiceRecognition.emit('۔', true));
  await expect.poll(text).toBe('السلام علیکم خوش آمدید بہت شکریہ۔');

  // Speaking with the caret before a word leaves a space after the new phrase.
  await page.evaluate(() => {
    const editor = window.tinymce.get('basic-example');
    const node = editor.getBody().firstChild.firstChild;
    editor.selection.setCursorLocation(node, 0);
  });
  await page.evaluate(() => window.__writerVoiceRecognition.emit('جناب', true));
  await expect.poll(text).toBe('جناب السلام علیکم خوش آمدید بہت شکریہ۔');
});

test('My Documents "Start with voice" handoff opens the Basic Writer panel without requesting the microphone', async ({ page }) => {
  await installRecognitionStub(page);
  await blockExternalServices(page);
  await page.goto('/?wu-voice=1', { waitUntil: 'commit', timeout: 15000 });

  const method = page.locator('[data-wu-basic-voice-method]');
  const panel = page.locator('[data-wu-basic-voice-panel]');
  await expect(method).toBeEnabled({ timeout: 10000 });
  await expect(panel).toBeVisible();
  expect(await page.evaluate(() => window.__writerVoiceConstructCount)).toBe(0);
  expect(new URL(page.url()).searchParams.has('wu-voice')).toBe(false);

  const start = page.locator('[data-wu-basic-voice-start]');
  const status = page.locator('[data-wu-basic-voice-status]');
  await start.click();
  await expect(status).toHaveText('Listening…');
});

test('My Documents voice handoff on an unsupported browser leaves typing available and the panel closed', async ({ page }) => {
  await page.addInitScript(() => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
  });
  await blockExternalServices(page);
  await page.goto('/?wu-voice=1', { waitUntil: 'commit', timeout: 15000 });

  const method = page.locator('[data-wu-basic-voice-method]');
  await expect(method).toBeDisabled({ timeout: 10000 });
  await expect(page.locator('[data-wu-basic-voice-panel]')).toBeHidden();
});

test('unsupported Rich Editor voice leaves Roman and direct typing available', async ({ page }) => {
  await page.addInitScript(() => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
  });
  await blockExternalServices(page);
  await page.goto('/urdu-editor.html', { waitUntil: 'commit', timeout: 15000 });

  const frameBody = page.frameLocator('#basic-example_ifr').locator('body');
  await expect(frameBody).toBeVisible({ timeout: 20000 });
  const method = page.locator('[data-wu-voice-method]');
  await expect(method).toBeDisabled({ timeout: 20000 });

  await frameBody.fill('یہ عام ٹائپنگ ہے۔');
  await expect(frameBody).toContainText('یہ عام ٹائپنگ ہے۔');
});

// Production Dec 2026: a blocked microphone was the top reason voice stopped
// before any text in the writers (81 in 30 days), and the note only said
// "allow it in your browser settings". The note now names where that is.
async function installUserAgent(page, userAgent) {
  await page.addInitScript((ua) => {
    Object.defineProperty(Navigator.prototype, 'userAgent', { get: () => ua, configurable: true });
  }, userAgent);
}

async function denyMicrophone(page) {
  await page.addInitScript(() => {
    window.SpeechRecognition.prototype.start = function () {
      window.__writerVoiceStartCount = (window.__writerVoiceStartCount || 0) + 1;
      queueMicrotask(() => {
        if (this.onerror) this.onerror({ error: 'not-allowed' });
        if (this.onend) this.onend();
      });
    };
  });
}

test('a blocked microphone on Android Chrome shows the Chrome steps and keeps typing available', async ({ page }) => {
  await installUserAgent(page, 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36');
  await installRecognitionStub(page);
  await denyMicrophone(page);
  await blockExternalServices(page);
  await page.goto('/?wu-voice=1', { waitUntil: 'commit', timeout: 15000 });

  await expect(page.locator('[data-wu-basic-voice-method]')).toBeEnabled({ timeout: 10000 });
  await page.locator('[data-wu-basic-voice-start]').click();
  await expect(page.locator('[data-wu-basic-voice-status]')).toHaveText('Permission blocked');
  const notice = page.locator('[data-wu-basic-voice-notice]');
  await expect(notice).toContainText('site controls icon beside the address bar');
  await expect(notice).toContainText('set Microphone to Allow');
  await expect(page.locator('[data-wu-basic-voice-start]')).toBeVisible();
});

test('a blocked microphone on iPhone Safari in the Urdu Keyboard shows the Safari steps', async ({ page }) => {
  await installUserAgent(page, 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1');
  await installRecognitionStub(page);
  await denyMicrophone(page);
  await blockExternalServices(page);
  await page.goto('/urdu-keyboard.html', { waitUntil: 'commit', timeout: 15000 });

  const method = page.locator('[data-wu-voice-method]');
  await expect(method).toBeEnabled({ timeout: 10000 });
  await method.click();
  await page.locator('[data-wu-voice-start]').click();
  await expect(page.locator('[data-wu-voice-status]')).toHaveText('Permission blocked');
  await expect(page.locator('[data-wu-voice-notice]')).toContainText('Website Settings → Microphone → Allow');
  await page.locator('#sater1 input[value="ا"]').click();
  await expect(page.locator('#write')).toHaveValue('ا');
});

test('inside the Facebook app browser, voice says to open the page in Chrome or Safari', async ({ page }) => {
  await installUserAgent(page, 'Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/139.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.0;]');
  await page.addInitScript(() => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
  });
  await blockExternalServices(page);
  await page.goto('/?wu-voice=1', { waitUntil: 'commit', timeout: 15000 });

  const method = page.locator('[data-wu-basic-voice-method]');
  await expect(method).toBeDisabled({ timeout: 10000 });
  await expect(method).toHaveAttribute('title', /Open this page in Chrome or Safari/);

  // Phones show no tooltips, so a tap opens the panel with the reason.
  // aria-disabled (not disabled) keeps it tappable; Playwright needs force.
  await method.click({ force: true });
  await expect(page.locator('[data-wu-basic-voice-panel]')).toBeVisible();
  await expect(page.locator('[data-wu-basic-voice-status]')).toHaveText('Voice unavailable');
  await expect(page.locator('[data-wu-basic-voice-notice]')).toContainText('Open this page in Chrome or Safari');
  await expect(page.locator('[data-wu-basic-voice-start]')).toBeHidden();
  await page.locator('#transliterateTextarea').fill('عام اردو لکھائی جاری ہے');
  await expect(page.locator('#transliterateTextarea')).toHaveValue('عام اردو لکھائی جاری ہے');
});

test('tapping unavailable Urdu Keyboard voice explains why instead of doing nothing', async ({ page }) => {
  await page.addInitScript(() => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
  });
  await blockExternalServices(page);
  await page.goto('/urdu-keyboard.html', { waitUntil: 'commit', timeout: 15000 });

  const method = page.locator('[data-wu-voice-method]');
  await expect(method).toBeDisabled({ timeout: 10000 });
  await method.click({ force: true });
  await expect(page.locator('[data-wu-voice-panel]')).toBeVisible();
  await expect(page.locator('[data-wu-voice-status]')).toHaveText('Voice unavailable');
  await expect(page.locator('[data-wu-voice-notice]')).toContainText('unavailable in this browser');
  await expect(page.locator('[data-wu-voice-start]')).toBeHidden();
  expect(await page.evaluate(() => Boolean(window.__writerVoiceStartCount))).toBe(false);
  await method.click({ force: true });
  await expect(page.locator('[data-wu-voice-panel]')).toBeHidden();
  await page.locator('#sater1 input[value="ا"]').click();
  await expect(page.locator('#write')).toHaveValue('ا');
});

// Nastaliq needs about twice the line height of Latin text. At the default
// 1.35, wrapped Urdu voice messages overlapped and were hard to read.
for (const [path, prefix] of [['/urdu/', 'data-wu-basic-voice'], ['/urdu/urdu-keyboard.html', 'data-wu-voice']]) {
  test(`Urdu voice messages on ${path} have room between their lines`, async ({ page }) => {
    await page.addInitScript(() => {
      delete window.SpeechRecognition;
      delete window.webkitSpeechRecognition;
    });
    await blockExternalServices(page);
    await page.goto(path, { waitUntil: 'commit', timeout: 15000 });

    const method = page.locator(`[${prefix}-method]`);
    await expect(method).toBeDisabled({ timeout: 10000 });
    await method.click({ force: true });
    const notice = page.locator(`[${prefix}-notice]`);
    await expect(notice).toContainText('دستیاب نہیں');
    const ratio = await notice.evaluate((el) => {
      const style = getComputedStyle(el);
      return parseFloat(style.lineHeight) / parseFloat(style.fontSize);
    });
    expect(ratio).toBeGreaterThanOrEqual(1.9);
  });
}

test('English voice messages keep their compact line height', async ({ page }) => {
  await page.addInitScript(() => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
  });
  await blockExternalServices(page);
  await page.goto('/urdu-keyboard.html', { waitUntil: 'commit', timeout: 15000 });
  const method = page.locator('[data-wu-voice-method]');
  await expect(method).toBeDisabled({ timeout: 10000 });
  await method.click({ force: true });
  const ratio = await page.locator('[data-wu-voice-notice]').evaluate((el) => {
    const style = getComputedStyle(el);
    return parseFloat(style.lineHeight) / parseFloat(style.fontSize);
  });
  expect(ratio).toBeLessThan(1.5);
});
