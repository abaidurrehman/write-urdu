const { test, expect } = require('@playwright/test');

const blockExternalServices = page => page.route(/^https?:\/\/(?!127\.0\.0\.1:8765)/, route => route.abort());

async function installRecognitionStub(page, mode = 'success') {
  await page.addInitScript(({ mode }) => {
    class FakeRecognition {
      constructor() {
        this.lang = '';
        this.continuous = false;
        this.interimResults = false;
        this.maxAlternatives = 0;
        window.__voiceRecognition = this;
      }

      start() {
        window.__voiceRecognitionStartCount = (window.__voiceRecognitionStartCount || 0) + 1;
        if (mode === 'denied') {
          queueMicrotask(() => {
            if (this.onerror) this.onerror({ error: 'not-allowed' });
            if (this.onend) this.onend();
          });
          return;
        }
        queueMicrotask(() => {
          if (this.onstart) this.onstart();
          if (this.onaudiostart) this.onaudiostart();
        });
      }

      stop() {
        queueMicrotask(() => { if (this.onend) this.onend(); });
      }

      abort() {
        queueMicrotask(() => { if (this.onend) this.onend(); });
      }

      emit(text, isFinal) {
        const result = { 0: { transcript: text }, isFinal: Boolean(isFinal), length: 1 };
        if (this.onresult) this.onresult({ resultIndex: 0, results: [result] });
      }
    }

    window.SpeechRecognition = FakeRecognition;
    window.webkitSpeechRecognition = FakeRecognition;
    window.__voiceRecognitionStartCount = 0;
  }, { mode });
}

async function installUserAgent(page, userAgent) {
  await page.addInitScript(({ userAgent }) => {
    Object.defineProperty(window.navigator, 'userAgent', {
      configurable: true,
      get: () => userAgent
    });
  }, { userAgent });
}

async function openVoice(page) {
  await blockExternalServices(page);
  await page.goto('/tools/urdu-voice-typing', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.locator('[data-urdu-voice-typing]').waitFor({ state: 'attached' });
}

test('mobile voice path starts from user action, requests Urdu and preserves interim/final text', async ({ page }) => {
  await installRecognitionStub(page, 'success');
  await openVoice(page);

  await expect(page.locator('[data-voice-status-pill]')).toHaveText('Ready');
  expect(await page.evaluate(() => window.__voiceRecognitionStartCount)).toBe(0);

  await page.locator('[data-voice-start]').click();
  await expect(page.locator('[data-voice-status-pill]')).toHaveText('Listening');

  const config = await page.evaluate(() => ({
    lang: window.__voiceRecognition.lang,
    continuous: window.__voiceRecognition.continuous,
    interimResults: window.__voiceRecognition.interimResults,
    maxAlternatives: window.__voiceRecognition.maxAlternatives,
    starts: window.__voiceRecognitionStartCount
  }));
  expect(config).toEqual({
    lang: 'ur-PK',
    continuous: true,
    interimResults: true,
    maxAlternatives: 1,
    starts: 1
  });

  await page.evaluate(() => window.__voiceRecognition.emit('السلام علیکم', false));
  await expect(page.locator('[data-voice-interim]')).toContainText('السلام علیکم');
  await expect(page.locator('#voiceTranscript')).toHaveValue('');

  await page.evaluate(() => window.__voiceRecognition.emit('السلام علیکم', true));
  await expect(page.locator('#voiceTranscript')).toHaveValue('السلام علیکم');

  await page.locator('#voiceTranscript').fill('السلام علیکم دوست');
  await page.evaluate(() => window.__voiceRecognition.emit('آج موسم اچھا ہے', true));
  await expect(page.locator('#voiceTranscript')).toHaveValue('السلام علیکم دوست آج موسم اچھا ہے');

  await page.locator('[data-voice-stop]').click();
  await expect(page.locator('[data-voice-status-pill]')).toHaveText('Text ready');
  await expect(page.locator('#voiceTranscript')).toHaveValue('السلام علیکم دوست آج موسم اچھا ہے');
  await expect(page.locator('[data-voice-start]')).toBeVisible();
});

test('mobile voice permission denial is bounded and leaves the transcript usable', async ({ page }) => {
  await installRecognitionStub(page, 'denied');
  await openVoice(page);

  expect(await page.evaluate(() => window.__voiceRecognitionStartCount)).toBe(0);
  await page.locator('[data-voice-start]').click();

  await expect(page.locator('[data-voice-status-pill]')).toHaveText('Permission blocked');
  await expect(page.locator('[data-voice-notice]')).toContainText('Microphone access was blocked');
  await expect(page.locator('[data-voice-support-note]')).toContainText(/Enable (?:microphone access|the microphone on Android)/);
  await expect(page.locator('[data-voice-support-note]')).toContainText('Microphone to Allow');
  await expect(page.locator('[data-voice-start]')).toBeVisible();

  await page.locator('#voiceTranscript').fill('میں پھر بھی یہاں اردو لکھ سکتا ہوں');
  await expect(page.locator('#voiceTranscript')).toHaveValue('میں پھر بھی یہاں اردو لکھ سکتا ہوں');
});

test('iPhone Safari permission denial shows the exact Safari recovery path', async ({ page }) => {
  await installUserAgent(page, 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1');
  await installRecognitionStub(page, 'denied');
  await openVoice(page);

  await page.locator('[data-voice-start]').click();

  const help = page.locator('[data-voice-support-note]');
  await expect(help).toContainText('Enable the microphone on iPhone or iPad');
  await expect(help).toContainText('Website Settings');
  await expect(help).toContainText('Apps → Safari → Microphone');
});

test('Android permission denial shows the Chrome site-permission recovery path', async ({ page }) => {
  await installUserAgent(page, 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36');
  await installRecognitionStub(page, 'denied');
  await openVoice(page);

  await page.locator('[data-voice-start]').click();

  const help = page.locator('[data-voice-support-note]');
  await expect(help).toContainText('Enable the microphone on Android');
  await expect(help).toContainText('Site settings → Microphone');
  await expect(help).toContainText('write-urdu.com');
});

// Production Nov-Dec 2026: voice network errors came mid-dictation, and the
// writers now reconnect (#328). The Voice Typing page has its own voice code;
// it gets the same reconnect, and records its voice starts, text and errors,
// which it never sent before (2,276 visits, 0 voice events in 30 days).
test('Voice Typing page reconnects after a mid-dictation drop and records voice events', async ({ page }) => {
  await installRecognitionStub(page, 'success');
  await openVoice(page);
  await page.waitForFunction(() => Boolean(window.WriteUrduTelemetry && window.WriteUrduTelemetry.trackInteraction), null, { timeout: 15000 });
  await page.evaluate(() => {
    window.__voiceEvents = [];
    const telemetry = window.WriteUrduTelemetry;
    for (const name of ['trackInteraction', 'trackOutcome', 'track']) {
      const original = telemetry[name];
      telemetry[name] = function (eventName, detail) {
        if (/^voice_/.test(eventName)) window.__voiceEvents.push(eventName + (detail && detail.error_category ? ':' + detail.error_category : ''));
        return original.apply(this, arguments);
      };
    }
  });
  const status = page.locator('[data-voice-status-pill]');
  const notice = page.locator('[data-voice-notice]');
  const transcript = page.locator('#voiceTranscript');
  const drop = () => page.evaluate(() => { const r = window.__voiceRecognition; r.onerror({ error: 'network' }); r.onend(); });

  await page.locator('[data-voice-start]').click();
  await expect(status).toHaveText('Listening');
  await page.evaluate(() => window.__voiceRecognition.emit('پہلا جملہ', true));
  await expect(transcript).toHaveValue('پہلا جملہ');

  await drop();
  await expect(status).toHaveText('Reconnecting');
  await expect(notice).toContainText('Your text is kept');
  await expect(page.locator('[data-voice-stop]')).toBeVisible();
  await expect(status).toHaveText('Listening', { timeout: 4000 });
  expect(await page.evaluate(() => window.__voiceRecognitionStartCount)).toBe(2);
  await page.evaluate(() => window.__voiceRecognition.emit('دوسرا جملہ', true));
  await expect(transcript).toHaveValue('پہلا جملہ دوسرا جملہ');

  // A reconnect that fails before new text stops without blaming the browser.
  await drop();
  await expect(status).toHaveText('Listening', { timeout: 4000 });
  await drop();
  await expect(page.locator('[data-voice-start]')).toBeVisible();
  await expect(notice).toContainText('lost its connection');
  await expect(notice).not.toContainText('Brave');
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => window.__voiceRecognitionStartCount)).toBe(3);
  await expect(transcript).toHaveValue('پہلا جملہ دوسرا جملہ');

  expect(await page.evaluate(() => window.__voiceEvents)).toEqual([
    'voice_started', 'voice_final', 'voice_error:network', 'voice_final', 'voice_error:network', 'voice_error:network'
  ]);
});

test('Voice Typing page does not retry a browser that never produced text', async ({ page }) => {
  await installRecognitionStub(page, 'success');
  await openVoice(page);
  await page.locator('[data-voice-start]').click();
  await expect(page.locator('[data-voice-status-pill]')).toHaveText('Listening');
  await page.evaluate(() => { const r = window.__voiceRecognition; r.onerror({ error: 'network' }); r.onend(); });
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => window.__voiceRecognitionStartCount)).toBe(1);
  await expect(page.locator('[data-voice-notice]')).toContainText('speech service');
});
