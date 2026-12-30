const { test, expect } = require('@playwright/test');

// Product Pulse, 30 days to 2026-12-30: Image to Text had 260 visits, 7 engaged and 0 copies. A live phone probe
// found the page reports nothing but page_session_started, that on a Pixel 7 "Extract Urdu text" sits below the fold
// once an image is chosen (y≈1227 of 839) and the result lands further down still. A browser benchmark kept
// sparse-text reading (PSM 11) as the best default but showed it can drop whole lines on some images, so people get
// a "Read as a full page" retry (PSM 3) they choose themselves.

const FRAGMENT = 'ہے۔';
const FULL_PAGE = 'میرا نام احمد ہے اور میں پاکستان سے ہوں۔ آج موسم بہت اچھا ہے۔';
// 1×1 white PNG: enough for the page's own image validation.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4//8/AAX+Av4N70a4AAAAAElFTkSuQmCC', 'base64');

// Stand-in for the Tesseract.js runtime: sparse reading returns a fragment, full-page reading returns every line.
const FAKE_TESSERACT = `
window.__ocrModes = [];
window.Tesseract = {
  PSM: { SPARSE_TEXT: '11', AUTO: '3' },
  OEM: { LSTM_ONLY: 1 },
  createWorker: function () {
    var mode = '11';
    return Promise.resolve({
      setParameters: function (params) { mode = String(params.tessedit_pageseg_mode); return Promise.resolve(); },
      recognize: function () {
        window.__ocrModes.push(mode);
        return Promise.resolve({ data: { text: mode === '3' ? ${JSON.stringify(FULL_PAGE)} : ${JSON.stringify(FRAGMENT)} } });
      },
      terminate: function () {}
    });
  }
};`;

async function openOcr(page) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const events = [];
  await page.route(/cdn\.jsdelivr\.net\/npm\/tesseract\.js@/, route => route.fulfill({ status: 200, contentType: 'application/javascript', body: FAKE_TESSERACT }));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:8765)(?!cdn\.jsdelivr\.net\/npm\/tesseract)/, route => route.abort());
  await page.route('**/api/events', route => {
    try {
      const body = JSON.parse(route.request().postData() || '{}');
      (body.events || [body]).forEach(event => events.push(event.event_name || event.name));
    } catch (error) { /* ignore */ }
    return route.fulfill({ status: 202, body: '{}' });
  });
  await page.addInitScript(() => {
    window.__outcomes = [];
    document.addEventListener('write-urdu:outcome', event => window.__outcomes.push(event.detail && event.detail.name));
  });
  await page.goto('/urdu-ocr', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => Boolean(window.WriteUrduTelemetry), null, { timeout: 10000 });
  return events;
}

async function chooseImage(page) {
  await page.setInputFiles('#ocrImage', { name: 'urdu.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('[data-ocr-start]')).toBeEnabled();
}

async function extract(page) {
  await page.locator('[data-ocr-start]').click();
  await expect(page.locator('[data-ocr-status-pill]')).toHaveText('Text extracted');
}

const inViewport = locator => locator.evaluate(element => {
  const rect = element.getBoundingClientRect();
  return rect.top >= 0 && rect.bottom <= window.innerHeight;
});

test('on phones choosing an image brings Extract Urdu text into view', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone layout');
  await openOcr(page);
  await chooseImage(page);
  await expect.poll(() => inViewport(page.locator('[data-ocr-start]'))).toBe(true);
});

test('on phones the extracted text is brought into view', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone layout');
  await openOcr(page);
  await chooseImage(page);
  await extract(page);
  await expect.poll(() => inViewport(page.locator('#ocrResult'))).toBe(true);
});

test('starting an extraction engages the session and Copy text records a copy', async ({ page }) => {
  const events = await openOcr(page);
  await chooseImage(page);
  await extract(page);
  await page.evaluate(() => window.WriteUrduTelemetry.flush(true));
  await expect.poll(() => events).toContain('tool_engaged');

  await page.locator('[data-ocr-copy]').click();
  await expect(page.locator('[data-ocr-notice]')).toContainText('copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(FRAGMENT);
  await expect.poll(() => page.evaluate(() => window.__outcomes)).toContain('copy_completed');
});

test('Read as a full page re-reads the image when lines are missing', async ({ page }) => {
  await openOcr(page);
  const retry = page.locator('[data-ocr-full-page]');
  await expect(retry).toBeHidden();
  await chooseImage(page);
  await extract(page);
  await expect(page.locator('#ocrResult')).toHaveValue(FRAGMENT);
  await expect(retry).toBeVisible();

  await retry.click();
  await expect(page.locator('#ocrResult')).toHaveValue(FULL_PAGE);
  expect(await page.evaluate(() => window.__ocrModes)).toEqual(['11', '3']);
  // The full-page reading has run; the next image starts again from the default.
  await expect(retry).toBeHidden();
  await chooseImage(page);
  await extract(page);
  expect(await page.evaluate(() => window.__ocrModes)).toEqual(['11', '3', '11']);
});

test('copy failure does not record a copy', async ({ page }) => {
  await openOcr(page);
  await chooseImage(page);
  await extract(page);
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('blocked'));
    document.execCommand = () => false;
  });
  await page.locator('[data-ocr-copy]').click();
  await expect(page.locator('[data-ocr-notice]')).toContainText('Copy was blocked');
  expect(await page.evaluate(() => window.__outcomes)).not.toContain('copy_completed');
});
