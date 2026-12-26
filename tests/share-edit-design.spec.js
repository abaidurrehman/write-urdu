const { test, expect } = require('@playwright/test');

// WU-UXR-002 Slice J (CARD-UX-016, 039): designer-background cards can be reopened from their
// public link, and "Your published cards" shows a picture, the words and Make a new version.
const SHARE_ID = 'Ab12Cd34';
const BACKGROUND_ID = 'royal-mughal-emerald';

async function blockExternal(page) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
}

async function mockPublish(page) {
  const posts = [];
  await page.route('**/api/shares', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    posts.push(route.request().postDataBuffer().toString('utf8'));
    const origin = new URL(route.request().url()).origin;
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ok: true, id: SHARE_ID, url: `${origin}/s/${SHARE_ID}`, manageToken: 'test-token' }) });
  });
  return posts;
}

async function openStudio(page) {
  await page.goto('/urdu-card-studio', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.WriteUrduCardStudioApp && document.querySelector('[data-card-content-action="sample"]')), null, { timeout: 15000 });
  await page.evaluate(() => localStorage.setItem('writeUrdu.sharePublishAcknowledged.v1', '1'));
}

async function applyDesignerBackground(page) {
  await page.waitForFunction(() => Boolean(window.WriteUrduCardStudioBackgroundLibrary && window.WriteUrduCardStudioBackgroundLibrary.applyById), null, { timeout: 15000 });
  const result = await page.evaluate(id => window.WriteUrduCardStudioBackgroundLibrary.applyById(id).then(r => ({ ok: r.ok })), BACKGROUND_ID);
  expect(result.ok).toBe(true);
  await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().background.type)).toBe('image');
}

async function publish(page) {
  await page.locator('[data-card-action="publish"]:visible').first().click();
  const confirm = page.locator('[data-wu-share-confirm]');
  if (await confirm.count()) await confirm.click();
  await expect(page.locator('[data-wu-share-url]')).toHaveValue(new RegExp(`/s/${SHARE_ID}$`), { timeout: 15000 });
}

function remixFrom(body) {
  const match = body.match(/name="remix_payload"\r?\n\r?\n([^\r\n]+)/);
  return match ? JSON.parse(match[1]) : null;
}

test('a designer-background card is published with its library id and never the image', async ({ page }) => {
  await blockExternal(page);
  const posts = await mockPublish(page);
  await openStudio(page);
  await page.locator('[data-card-content-action="sample"]').click();
  await applyDesignerBackground(page);
  await publish(page);
  const remix = remixFrom(posts[0]);
  expect(remix.project.background.type).toBe('library');
  expect(remix.project.background.id).toBe(BACKGROUND_ID);
  expect(JSON.stringify(remix)).not.toMatch(/imageAssetId|data:image|blob:/);
});

test('an uploaded photo is never sent as a library background', async ({ page }) => {
  await blockExternal(page);
  const posts = await mockPublish(page);
  await openStudio(page);
  await page.locator('[data-card-content-action="sample"]').click();
  await applyDesignerBackground(page);
  // The person then uploads their own photo over the designer background.
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGNgYGD4z0AswK4SAFXuAf8EPy+xAAAAAElFTkSuQmCC', 'base64');
  await page.locator('#cardImage').setInputFiles({ name: 'mine.png', mimeType: 'image/png', buffer: png });
  await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().background.libraryId || null)).toBeNull();
  await publish(page);
  const remix = remixFrom(posts[0]);
  expect(remix.project.background.type).not.toBe('library');
  expect(remix.project.background.id).toBeUndefined();
});

function recipientFixture() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
  <body><main><p data-share-public-text>عید مبارک ہو</p><button type="button" data-share-edit>Edit this design</button><p data-share-status role="status"></p></main>
  <script src="/js/workspace-journey-registry.js"></script><script src="/js/create-publish-boundaries-registry.js"></script>
  <script src="/js/workspace-handoff.js"></script><script src="/js/share-publish-core.js"></script><script src="/js/share-page.js"></script></body></html>`;
}

const sharedProject = {
  version: 2, useCase: 'quote', presetId: 'portrait', templateId: 'classic-nastaliq',
  text: {
    value: 'عید مبارک ہو', fontFamily: 'Noto Nastaliq Urdu', fontMode: 'auto', fontSize: 64, minFontSize: 24, maxFontSize: 120,
    color: '#fff3d2', align: 'center', verticalAlign: 'center', lineHeight: 1.8, shadow: 'none',
    transform: { x: 0.14, y: 0.3, width: 0.72, height: 0.4, horizontalAnchor: 'center', verticalAnchor: 'center', rotation: 0, positionCustomized: true, widthCustomized: false }
  },
  attribution: { enabled: false, value: '', fontFamily: 'Noto Nastaliq Urdu', fontSizeRatio: 0.5, color: '#fff3d2' },
  background: { type: 'library', id: BACKGROUND_ID, color: '#fbf7ef', gradientId: null, fit: 'cover', positionX: 0.5, positionY: 0.4, overlayColor: '#000000', overlayOpacity: 0.22, blur: 0 },
  watermark: { enabled: false, position: 'bottom-left' }
};

test('Edit this design reopens the same designer background, words and layout', async ({ page }) => {
  await blockExternal(page);
  await page.route(`**/s/${SHARE_ID}`, route => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: recipientFixture() }));
  await page.route(`**/api/shares/${SHARE_ID}`, route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, share: { id: SHARE_ID, remix_mode: 'design', remix_payload: { version: 1, project: sharedProject } } }) }));
  await page.goto(`/s/${SHARE_ID}`);
  await page.locator('[data-share-edit]').click();
  await page.waitForURL(/urdu-card-studio/, { timeout: 15000 });
  await expect(page.locator('html')).toHaveAttribute('data-wu-public-share-remix-restored', 'true', { timeout: 20000 });
  // The background image loads after the hand-off; the restore then puts back the card's own colours and layout.
  await expect(page.locator('html')).toHaveAttribute('data-wu-public-share-background', 'restored', { timeout: 20000 });
  const state = await page.evaluate(() => window.WriteUrduCardStudioApp.getState());
  expect(state.background.libraryId).toBe(BACKGROUND_ID);
  expect(state.background.type).toBe('image');
  expect(state.text.value).toBe('عید مبارک ہو');
  expect(state.text.color).toBe('#fff3d2');
  expect(state.text.transform.y).toBeCloseTo(0.3, 3);
  expect(state.background.positionY).toBeCloseTo(0.4, 3);
  expect(state.background.overlayOpacity).toBeCloseTo(0.22, 3);
  expect(state.presetId).toBe('portrait');
});

test('Your published cards shows a picture and the words, and Make a new version reopens the card', async ({ page }) => {
  await blockExternal(page);
  await mockPublish(page);
  await openStudio(page);
  await page.locator('[data-card-content-action="sample"]').click();
  const published = await page.evaluate(() => window.WriteUrduCardStudioApp.getState().text.value);
  await publish(page);
  await page.keyboard.press('Escape');

  // Start a different card, as someone coming back later would.
  await page.evaluate(() => window.WriteUrduCardStudioApp.forkProject());
  await page.locator('#cardText').fill('یہ ایک نیا کارڈ ہے');
  await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().text.value)).toBe('یہ ایک نیا کارڈ ہے');

  // Slice O: on phones Reset and Your published cards sit under More in the finish row.
  if (await page.locator('[data-card-more-toggle]').isVisible()) await page.locator('[data-card-more-toggle]').click();
  await page.locator('.wu-share-manage-trigger').first().click();
  const dialog = page.locator('.wu-share-dialog');
  await expect(dialog.locator('h2')).toHaveText('Your published cards');
  const row = dialog.locator('.wu-share-list-item').first();
  const thumb = row.locator('img[data-wu-share-thumb]');
  await expect(thumb).toBeVisible();
  const src = await thumb.getAttribute('src');
  expect(src).toMatch(/^data:image\/jpeg;base64,/);
  expect(Buffer.from(src.split(',')[1], 'base64').length).toBeLessThanOrEqual(8 * 1024);
  await expect(row).toContainText(published.replace(/\s+/g, ' ').trim().slice(0, 20));
  await row.locator('[data-wu-share-new-version]').click();
  await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().text.value)).toBe(published);
});

test('Make a new version reopens the design from its page when the card is no longer on this device', async ({ page }) => {
  await blockExternal(page);
  await page.route(`**/api/shares/${SHARE_ID}`, route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, share: { id: SHARE_ID, remix_mode: 'design', remix_payload: { version: 1, project: sharedProject } } }) }));
  await openStudio(page);
  await page.evaluate(id => localStorage.setItem('writeUrdu.shareManagement.v1', JSON.stringify({ items: { [id]: { token: 't', url: location.origin + '/s/' + id, createdAt: new Date().toISOString(), excerpt: 'عید مبارک ہو', thumbnail: '', projectId: 'card_gone_elsewhere' } } })), SHARE_ID);
  await page.reload({ waitUntil: 'domcontentloaded' });
  // Slice O: on phones Reset and Your published cards sit under More in the finish row.
  if (await page.locator('[data-card-more-toggle]').isVisible()) await page.locator('[data-card-more-toggle]').click();
  await page.locator('.wu-share-manage-trigger').first().click();
  const row = page.locator('.wu-share-dialog .wu-share-list-item').first();
  await expect(row).toContainText('عید مبارک ہو');
  await Promise.all([page.waitForEvent('load', { timeout: 20000 }), row.locator('[data-wu-share-new-version]').click()]);
  await expect(page.locator('html')).toHaveAttribute('data-wu-public-share-background', 'restored', { timeout: 20000 });
  expect(await page.evaluate(() => window.WriteUrduCardStudioApp.getState().background.libraryId)).toBe(BACKGROUND_ID);
  expect(await page.evaluate(() => window.WriteUrduCardStudioApp.getState().text.value)).toBe('عید مبارک ہو');
});
