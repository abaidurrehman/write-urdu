const { test, expect } = require('@playwright/test');

// WU-UXR-002 Slice L (CARD-UX-026, 027): phone-friendly Greeting and Notice defaults with an
// emphasised first line, plus a "Make the first line a heading" switch.
async function openStudio(page) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
  await page.goto('/urdu-card-studio', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.WriteUrduCardStudioApp && document.querySelector('[data-card-use-case="notice"]')), null, { timeout: 15000 });
}

async function useSample(page) {
  await page.locator('button[data-card-step="content"]').first().click();
  await page.locator('[data-card-content-action="sample"]').click();
}

async function chooseUseCase(page, id) {
  await page.locator('button[data-card-step="format"]').first().click();
  const button = page.locator(`[data-card-use-case="${id}"]`);
  await button.scrollIntoViewIfNeeded();
  await button.click();
}

const layoutSizes = page => page.evaluate(() => {
  const layout = window.WriteUrduCardStudioApp.getLayouts().text;
  const written = layout.lines.filter(line => line.text);
  return { first: written[0] && (written[0].fontSize || layout.fontSize), second: written[1] && (written[1].fontSize || layout.fontSize), overflow: layout.overflow };
});

test('Notice is a tall 1080×1350 card with a heading first line in Naskh', async ({ page }) => {
  await openStudio(page);
  await expect(page.locator('[data-card-use-case="notice"] strong')).toHaveText('Notice');
  await chooseUseCase(page, 'notice');
  await useSample(page);
  await expect(page.locator('[data-card-dimensions]')).toHaveText('1080 × 1350 px');
  const state = await page.evaluate(() => window.WriteUrduCardStudioApp.getState());
  expect(state.useCase).toBe('notice');
  expect(state.text.emphasis).toBe('first-line');
  expect(state.text.fontFamily).toBe('Noto Naskh Arabic');
  await expect.poll(async () => (await layoutSizes(page)).second || 0).toBeGreaterThan(0);
  const sizes = await layoutSizes(page);
  expect(sizes.first).toBeGreaterThanOrEqual(sizes.second * 1.35);
  expect(sizes.overflow).toBe(false);
  await expect(page.locator('[data-card-text-warning]')).toBeHidden();
});

test('Greeting is a square card on a designer background in Nastaliq with a heading first line', async ({ page }) => {
  await openStudio(page);
  await expect(page.locator('[data-card-use-case="greeting"] strong')).toHaveText('Greeting');
  await chooseUseCase(page, 'greeting');
  await expect(page.locator('[data-card-dimensions]')).toHaveText('1080 × 1080 px');
  await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().background.libraryId || null), { timeout: 15000 }).toBe('royal-mughal-emerald');
  await useSample(page);
  const state = await page.evaluate(() => window.WriteUrduCardStudioApp.getState());
  expect(state.useCase).toBe('greeting');
  expect(state.text.emphasis).toBe('first-line');
  expect(state.text.fontFamily).toBe('Noto Nastaliq Urdu');
  await expect.poll(async () => (await layoutSizes(page)).second || 0).toBeGreaterThan(0);
  const sizes = await layoutSizes(page);
  expect(sizes.first).toBeGreaterThanOrEqual(sizes.second * 1.35);
  expect(sizes.overflow).toBe(false);
});

test('Make the first line a heading switches emphasis on and off and can be undone', async ({ page }) => {
  await openStudio(page);
  await page.locator('[data-card-content-action="sample"]').click();
  await page.locator('button[data-card-step="style"]').first().click();
  const toggle = page.locator('[data-card-emphasis]');
  await expect(toggle).toBeVisible();
  await expect(page.locator('label:has([data-card-emphasis])')).toContainText('Make the first line a heading');
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().text.emphasis)).toBe('first-line');
  await toggle.uncheck();
  await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().text.emphasis)).toBe('none');
  // Slice O: on phones Undo sits under More in the finish row.
  if (await page.locator('[data-card-more-toggle]').isVisible()) await page.locator('[data-card-more-toggle]').click();
  await page.locator('[data-card-ui-action="undo"]').first().click();
  await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().text.emphasis)).toBe('first-line');
  await expect(toggle).toBeChecked();
});

test('a card saved as Greeting / Announcement still opens, as Notice', async ({ page }) => {
  await openStudio(page);
  await page.evaluate(() => {
    const app = window.WriteUrduCardStudioApp;
    app.replaceState(Object.assign({}, app.getState(), { useCase: 'announcement' }));
  });
  expect(await page.evaluate(() => window.WriteUrduCardStudioApp.getState().useCase)).toBe('notice');
});

test('the Urdu Card Studio names the new choices in Urdu', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
  await page.goto('/urdu/urdu-card-studio', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.WriteUrduCardStudioApp && document.querySelector('[data-card-use-case="notice"]')), null, { timeout: 15000 });
  await expect(page.locator('[data-card-use-case="greeting"] strong')).toHaveText('مبارکباد / سلام');
  await expect(page.locator('[data-card-use-case="notice"] strong')).toHaveText('اعلان / نوٹس');
  await expect(page.locator('label:has([data-card-emphasis])')).toContainText('پہلی سطر کو سرخی بنائیں');
});
