const { test, expect } = require('@playwright/test');

// "Show QR code" beside Copy link turns a public Write Urdu link into a
// printable code: for notices, posters and invitations that should open the
// Urdu writing or card online. The QR is drawn on the device from the link.
const SHARE_ID = 'Ab12Cd34';

async function blockExternal(page) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
}

async function mockPublish(page) {
  await page.route('**/api/shares', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    const origin = new URL(route.request().url()).origin;
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ok: true, id: SHARE_ID, url: `${origin}/s/${SHARE_ID}`, manageToken: 'test-token' }) });
  });
}

async function expectQrFor(page, scope, url) {
  const toggle = scope.locator('[data-wu-share-qr-toggle]');
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const panel = scope.locator('[data-wu-share-qr]');
  await expect(panel).toBeVisible();
  const code = panel.locator('canvas.wu-share-qr-code');
  await expect(code).toHaveAttribute('data-wu-share-qr-url', url, { timeout: 10000 });
  const box = await code.boundingBox();
  expect(box.width).toBeGreaterThan(100);
  const download = panel.locator('[data-wu-share-qr-download]');
  await expect(download).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
  expect(file.suggestedFilename()).toMatch(/qr\.png$/);
  await toggle.click();
  await expect(panel).toBeHidden();
}

test('Card Studio link dialog offers a printable QR code of the public link', async ({ page }) => {
  await blockExternal(page);
  await mockPublish(page);
  await page.goto('/urdu-card-studio', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.WriteUrduCardStudioApp && document.querySelector('[data-card-content-action="sample"]')), null, { timeout: 15000 });
  await page.locator('[data-card-content-action="sample"]').click();
  await page.locator('[data-card-action="publish"]:visible').first().click();
  const confirm = page.locator('[data-wu-share-confirm]');
  if (await confirm.count()) await confirm.click();
  const url = `${new URL(page.url()).origin}/s/${SHARE_ID}`;
  await expect(page.locator('[data-wu-share-url]')).toHaveValue(url, { timeout: 10000 });
  await expectQrFor(page, page.locator('.wu-share-dialog'), url);
});

test('Basic Writer link dialog offers a printable QR code of the public link', async ({ page }) => {
  await blockExternal(page);
  await mockPublish(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(document.querySelector('[data-wu-basic-command-toolbar] [data-wu-command-action="share"]')), null, { timeout: 15000 });
  const editor = page.locator('#transliterateTextarea');
  await editor.fill('یہ ایک اعلان ہے');
  await editor.dispatchEvent('input');
  const share = page.locator('[data-wu-basic-command-toolbar] [data-wu-command-action="share"]');
  await expect(share).toBeEnabled();
  await share.click();
  const publish = page.locator('[data-wu-basic-publish-confirm]').first();
  await publish.waitFor({ state: 'visible', timeout: 10000 });
  await publish.click();
  const url = `${new URL(page.url()).origin}/s/${SHARE_ID}`;
  await expect(page.locator('[data-wu-share-url]')).toHaveValue(url, { timeout: 10000 });
  await expectQrFor(page, page.locator('.wu-share-dialog'), url);
});

function recipientFixture() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/css/share-page.css"></head>
  <body><main class="share-shell"><p data-share-public-text>عید مبارک</p>
  <div class="share-actions"><div class="share-row share-row-utilities"><button class="share-button quiet" type="button" data-share-copy>Copy link</button><a class="share-button quiet" href="/">Write Urdu</a></div></div>
  <p data-share-status role="status"></p></main>
  <script src="/js/share-publish-core.js"></script><script src="/js/share-link-qr.js"></script><script src="/js/share-page.js"></script></body></html>`;
}

test('the public share page offers a printable QR code of its own link', async ({ page }) => {
  await blockExternal(page);
  await page.route(`**/s/${SHARE_ID}`, route => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: recipientFixture() }));
  await page.goto(`/s/${SHARE_ID}`);
  const url = `${new URL(page.url()).origin}/s/${SHARE_ID}`;
  await expectQrFor(page, page.locator('main'), url);
});
