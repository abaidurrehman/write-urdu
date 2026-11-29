const { test, expect } = require('@playwright/test');
// Sharing actions sit in each card's Send panel (WU-UXR-002 Slice N).
async function openSend(page, id) {
  const send = page.locator(`#card-${id} [data-urdu-cards-send]`);
  if ((await send.getAttribute('aria-expanded')) !== 'true') await send.click();
}


async function blockExternal(page) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::\d+)?(?:\/|$))/, route => route.abort());
}

test('homepage language counterpart is crawlable and preserves Basic Writer text', async ({ page }) => {
  await blockExternal(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const editor = page.locator('#transliterateTextarea');
  await editor.fill('mera urdu matn');
  const switcher = page.locator('[data-wu-language-toggle]');
  await expect(switcher).toHaveAttribute('href', '/urdu/');
  await switcher.click();
  await expect(page).toHaveURL(/\/urdu\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ur');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('h1')).toContainText('انگریزی حروف');
  await expect(page.locator('#transliterateTextarea')).toHaveValue('mera urdu matn');
  await expect(page.locator('[data-wu-language-toggle]')).toHaveAttribute('href', '/');
});

test('keyboard counterpart keeps product route and locale', async ({ page }) => {
  await blockExternal(page);
  await page.goto('/urdu-keyboard', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-wu-language-toggle]')).toHaveAttribute('href', '/urdu/urdu-keyboard');
  await page.locator('[data-wu-language-toggle]').click();
  await expect(page).toHaveURL(/\/urdu\/urdu-keyboard$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ur');
  await expect(page.locator('h1')).toContainText('اردو کی بورڈ');
  await expect(page.locator('[data-wu-language-toggle]')).toHaveAttribute('href', '/urdu-keyboard');
});

test('nested Urdu voice route loads shared root assets without local 404s', async ({ page }) => {
  const local404s = [];
  page.on('response', response => {
    const url = new URL(response.url());
    if (url.hostname === '127.0.0.1' && response.status() === 404) local404s.push(url.pathname);
  });
  await blockExternal(page);
  await page.goto('/urdu/tools/urdu-voice-typing', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'ur');
  await expect(page.locator('#voiceTranscript')).toBeVisible();
  expect(local404s.filter(path => /^\/urdu\/(?:js|css|image)\//.test(path))).toEqual([]);
});

test('Phase 1 Urdu command surfaces are localized in initial product UI', async ({ page }) => {
  await blockExternal(page);

  await page.goto('/urdu/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-actions')).not.toHaveAttribute('aria-label', 'Editor actions');
  await expect(page.locator('.home-actions')).toHaveAttribute('aria-label', /[\u0600-\u06FF]/);
  await expect(page.locator('[data-copy-target="#transliterateTextarea"]')).toContainText('متن کاپی کریں');
  await expect(page.locator('[data-wu-basic-more-toggle]')).toContainText('مزید');
  await expect(page.locator('[data-wu-command-action="preview"]')).toContainText('پیش منظر');
  const compact = await page.evaluate(() => window.matchMedia('(max-width: 767px)').matches);
  const proof = compact ? page.locator('.page-intro') : page.locator('.input-mode-note');
  await expect(proof).toBeVisible();
  await expect(proof).toContainText('mera khayal hai');
  await expect(proof).toContainText('میرا خیال ہے');

  await page.goto('/urdu/urdu-keyboard', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.keyboard-actions')).not.toHaveAttribute('aria-label', 'Editor actions');
  await expect(page.locator('.keyboard-actions')).toHaveAttribute('aria-label', /[\u0600-\u06FF]/);
  await expect(page.locator('[data-copy-target="#write"]')).toContainText('متن کاپی کریں');
  await page.locator('input.bt[value="ا"]').click();
  await expect(page.locator('#write')).toHaveValue(/ا/);
  await expect(page.getByText('اردو کی بورڈ کیسے استعمال کریں')).toBeVisible();

  await page.goto('/urdu/urdu-editor', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-actions-group-create')).toHaveAttribute('aria-label', 'اپنی دستاویز سے تخلیق کریں');
  await expect(page.locator('.home-actions-group-create [data-create-card]')).toContainText('اردو کارڈ بنائیں');
  await expect(page.locator('[data-input-mode-control]')).toHaveAttribute('aria-label', 'لکھنے کا طریقہ');
  await expect(page.locator('[data-batch-title]')).toContainText('اردو لکھنے کے دو طریقے');

  // These controls are intentionally mounted only when their responsive runtime has a host.
  // Whenever they render, URL-owned Urdu must govern their visible and accessible copy.
  const journeyCard = page.locator('[data-wu-journey="write-to-card"]');
  if (await journeyCard.count()) {
    await expect(journeyCard).toContainText('اس اردو کو کارڈ بنا کر شیئر کریں');
    await expect(page.locator('[data-wu-journey-panel]')).not.toContainText('Create & share this Urdu');
  }
  const headerShare = page.locator('[data-wu-authoring-share-primary]');
  if (await headerShare.count()) {
    await expect(headerShare).toHaveAttribute('aria-label', /[\u0600-\u06FF]/);
  }
});

test('locale telemetry keeps normalized route while distinguishing Urdu and English', async ({ page }) => {
  const acquisition = [];
  await page.route('**/api/acquisition', async route => {
    const request = route.request();
    acquisition.push(request.postDataJSON());
    await route.fulfill({ status: 202, contentType: 'application/json', body: '{"accepted":1}' });
  });
  await blockExternal(page);

  await page.goto('/urdu/', { waitUntil: 'domcontentloaded' });
  await expect.poll(() => acquisition.length).toBeGreaterThan(0);
  expect(acquisition.at(-1)).toMatchObject({ route: '/', locale: 'ur' });

  acquisition.length = 0;
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect.poll(() => acquisition.length).toBeGreaterThan(0);
  expect(acquisition.at(-1)).toMatchObject({ route: '/', locale: 'en' });
});

test('newest card routes have crawlable Urdu pages and localized runtime controls', async ({ page }) => {
  await blockExternal(page);

  await page.goto('/urdu/urdu-card-gallery', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'ur');
  await expect(page.locator('h1')).toHaveText('اپنا اردو متن ہر کارڈ پر دیکھیں');
  await expect(page.locator('[data-card-gallery-preview]')).toHaveCount(55);
  await expect(page.locator('[data-card-gallery-count]')).toHaveText('55 ڈیزائنز');
  await expect(page.locator('[data-card-gallery-filter="all"]')).toHaveText('سب');
  await expect(page.locator('[data-card-gallery-choose]').first()).toHaveText('یہ ڈیزائن استعمال کریں');
  await expect(page.locator('[data-wu-language-toggle]')).toHaveAttribute('href', '/urdu-card-gallery');
  await expect(page.locator('body')).not.toContainText('See your Urdu on every card');
  await expect(page.locator('body')).not.toContainText('Example preview');

  await page.goto('/urdu/urdu-cards', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'ur');
  await expect(page.locator('h1')).toHaveText('تیار شدہ اردو کارڈز');
  await expect(page.locator('.card-gallery-card')).toHaveCount(157);
  await expect(page.locator('[data-urdu-cards-count]')).toHaveText('157 کارڈز');
  await expect(page.locator('[data-urdu-cards-filter="all"]')).toHaveText('سب');
  await expect(page.locator('[data-urdu-cards-start]')).toContainText('آپ کیسے شروع کرنا چاہتے ہیں؟');
  await expect(page.locator('[data-urdu-cards-start-choice="own-words"]')).toHaveAttribute('href', '/urdu/urdu-card-gallery');
  await openSend(page, 'dua-1');
  await expect(page.locator('[data-urdu-cards-send]').first()).toHaveText('بھیجیں');
  await expect(page.locator('[data-urdu-cards-image-share]').first()).toHaveText('تصویر بھیجیں');
  await expect(page.locator('[data-urdu-cards-edit]').first()).toHaveText('اپنی مرضی سے بنائیں');
  await expect(page.locator('[data-urdu-cards-whatsapp-status]').first()).toHaveText('واٹس ایپ اسٹیٹس');
  await expect(page.locator('[data-urdu-cards-share]').first()).toHaveText('لنک بنائیں');
  await expect(page.locator('[data-wu-language-toggle]')).toHaveAttribute('href', '/urdu-cards');
  await expect(page.locator('body')).not.toContainText('Ready-made Urdu cards');
  await expect(page.locator('body')).not.toContainText('Edit in Card Studio');

  await page.route('**/api/shares', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false}' }));
  await page.evaluate(() => {
    navigator.share = () => Promise.reject(new Error('share unavailable'));
    window.__copiedUrduCardUrl = null;
    navigator.clipboard.writeText = value => { window.__copiedUrduCardUrl = value; return Promise.resolve(); };
  });
  await page.locator('[data-urdu-cards-share]').first().click();
  // The one-time public-link question comes first, in Urdu (WU-UXR-002 Slice F).
  await expect(page.locator('dialog[data-wu-share-consent] [data-wu-share-confirm]')).toHaveText('لنک بنائیں');
  await page.locator('dialog[data-wu-share-consent] [data-wu-share-confirm]').click();
  await expect(page.locator('[data-urdu-cards-status]')).toHaveText('لنک کاپی ہو گیا۔');
  await expect.poll(() => page.evaluate(() => window.__copiedUrduCardUrl)).toMatch(/^https:\/\/write-urdu\.com\/urdu\/urdu-cards#card-/);
});
// The header can run before locale-route.js has loaded (both are deferred, and the header code loads later).
// Its fallback must still give an Urdu page an English switch to the product page, not the Urdu page itself.
test('the language switch is right even when the locale route loads late', async ({ page }) => {
  await blockExternal(page);
  await page.route('**/js/locale-route.js', route => route.abort());
  for (const [urdu, english] of [['/urdu/urdu-cards', '/urdu-cards'], ['/urdu/urdu-card-gallery', '/urdu-card-gallery'], ['/urdu/', '/']]) {
    await page.goto(urdu, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-wu-language-toggle]')).toHaveAttribute('href', english);
  }
});
