const { test, expect } = require('@playwright/test');

// WU-UXR-002 Slice M (CARD-UX-017): the WhatsApp Status and Instagram makers start on a designer
// background without a safe-area warning, show the author field, can make a public link, and
// "Open the full Urdu Card Studio" carries the text and design.
const SHARE_ID = 'Mk12Ab34';
const MAKERS = [
  { route: '/urdu-whatsapp-status-maker', background: 'moonlit-poetry-night', size: '1080 × 1920 px' },
  { route: '/urdu-instagram-post-maker', background: 'ink-wash-poetry', size: '1080 × 1350 px' }
];

async function openMaker(page, route) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await page.goto(route, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.WriteUrduCardStudioApp && window.WriteUrduSocialDirectApp), null, { timeout: 15000 });
}

for (const maker of MAKERS) {
  test(`${maker.route} starts on a designer background with no safe-area warning`, async ({ page }) => {
    await openMaker(page, maker.route);
    await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().background.libraryId || null), { timeout: 20000 }).toBe(maker.background);
    await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().background.type)).toBe('image');
    const state = await page.evaluate(() => window.WriteUrduCardStudioApp.getState());
    expect(state.text.fontFamily).toBe('Noto Nastaliq Urdu');
    await expect(page.locator('[data-card-dimensions]')).toHaveText(maker.size);
    await page.waitForTimeout(500);
    await expect(page.locator('[data-social-safe-warning]')).toBeHidden();
    await expect(page.locator('[data-card-field="attribution.value"]')).toBeVisible();
  });

  test(`${maker.route} keeps a returning card's own background`, async ({ page }) => {
    await openMaker(page, maker.route);
    await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().background.libraryId || null), { timeout: 20000 }).toBe(maker.background);
    await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().background.type)).toBe('image');
    // The person switches to a plain gradient; reopening must not put the designer background back.
    await page.evaluate(() => { const app = window.WriteUrduCardStudioApp; app.replaceState(Object.assign({}, app.getState(), { background: Object.assign({}, app.getState().background, { type: 'gradient', gradientId: 'ocean' }) })); app.scheduleSave(); });
    await page.waitForTimeout(1200);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.WriteUrduCardStudioApp && window.WriteUrduSocialDirectApp), null, { timeout: 15000 });
    await page.waitForTimeout(2500);
    expect(await page.evaluate(() => window.WriteUrduCardStudioApp.getState().background.type)).toBe('gradient');
  });

  test(`${maker.route} can make a public link with Get link`, async ({ page }) => {
    const posts = [];
    await page.route('**/api/shares', async route => {
      if (route.request().method() !== 'POST') return route.continue();
      posts.push(route.request().postDataBuffer().toString('utf8'));
      const origin = new URL(route.request().url()).origin;
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ok: true, id: SHARE_ID, url: `${origin}/s/${SHARE_ID}`, manageToken: 't' }) });
    });
    await openMaker(page, maker.route);
    await page.evaluate(() => localStorage.setItem('writeUrdu.sharePublishAcknowledged.v1', '1'));
    const getLink = page.locator('.social-maker-direct-actions [data-card-action="publish"]');
    await expect(getLink).toBeVisible({ timeout: 15000 });
    await expect(getLink).toHaveText('Get link');
    await page.locator('#cardText').fill('یہ میرا اسٹیٹس ہے');
    await getLink.click();
    const confirm = page.locator('[data-wu-share-confirm]');
    if (await confirm.count()) await confirm.click();
    await expect(page.locator('[data-wu-share-url]')).toHaveValue(new RegExp(`/s/${SHARE_ID}$`), { timeout: 15000 });
    expect(posts.length).toBe(1);
    expect(posts[0]).toContain('name="public_text"');
    await expect(page.locator('.wu-share-dialog [data-wu-share-whatsapp]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.wu-share-manage-trigger')).toBeVisible();
  });

  test(`${maker.route} Open the full Urdu Card Studio carries the text and design`, async ({ page }) => {
    await openMaker(page, maker.route);
    await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().background.libraryId || null), { timeout: 20000 }).toBe(maker.background);
    await page.locator('#cardText').fill('یہ متن کارڈ اسٹوڈیو تک جائے');
    await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().text.value)).toBe('یہ متن کارڈ اسٹوڈیو تک جائے');
    const link = page.locator('a[data-social-open-studio]');
    await expect(link).toHaveText('Open the full Urdu Card Studio');
    await link.scrollIntoViewIfNeeded();
    await Promise.all([page.waitForURL(/\/urdu-card-studio/, { timeout: 15000 }), link.click()]);
    await expect(page.locator('#cardText')).toHaveValue('یہ متن کارڈ اسٹوڈیو تک جائے', { timeout: 15000 });
    expect(await page.evaluate(() => window.WriteUrduCardStudioApp.getState().background.type)).toBe('image');
  });
}

// A slow designer image must never land on a card whose template changed meanwhile (CI caught this race).
test('slow designer image never overwrites a template chosen meanwhile', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await page.route('**/assets/card-studio/backgrounds/**', async r => { await new Promise(res => setTimeout(res, 2500)); await r.continue(); });
  await page.goto('/urdu-instagram-post-maker', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.WriteUrduCardStudioApp && window.WriteUrduCardStudio));
  await page.evaluate(() => { const app = window.WriteUrduCardStudioApp; const t = window.WriteUrduCardStudio.TEMPLATES.find(i => i.textAlign === 'right' && i.background.type === 'solid'); app.replaceState(window.WriteUrduCardStudio.applyTemplate(app.getState(), t.id)); });
  await page.waitForTimeout(6000);
  expect(await page.evaluate(() => window.WriteUrduCardStudioApp.getState().background.type)).toBe('solid');
});
