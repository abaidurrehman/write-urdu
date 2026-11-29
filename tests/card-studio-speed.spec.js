const { test, expect } = require('@playwright/test');

// WU-UXR-002 Slice P1 (CARD-UX-029): voice typing and passage conversion load after Card Studio is ready,
// so fewer scripts stand between a slow phone and a usable editor; both still appear and work.
const LATE = ['/js/batch-transliteration.js', '/js/voice-input-core.js', '/js/unified-urdu-input.js', '/js/writer-voice-input.js'];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      window.__scriptsAtDcl = performance.getEntriesByType('resource')
        .filter(entry => entry.initiatorType === 'script' || /\.m?js(\?|$)/.test(entry.name))
        .map(entry => new URL(entry.name).pathname);
      window.__scriptTagsAtDcl = [...document.scripts].map(script => script.getAttribute('src')).filter(Boolean);
    });
  });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
});

test('voice and passage conversion scripts are not on the path to a usable editor', async ({ page }) => {
  await page.goto('/urdu-card-studio', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Array.isArray(window.__scriptsAtDcl));
  const atDcl = await page.evaluate(() => ({ loaded: window.__scriptsAtDcl, tags: window.__scriptTagsAtDcl }));
  for (const path of LATE) {
    expect(atDcl.tags.some(src => src.replace(/^\//, '') === path.replace(/^\//, '')), path + ' is not a page script tag').toBe(false);
    expect(atDcl.loaded, path + ' not loaded before the page is ready').not.toContain(path);
  }
  expect(atDcl.loaded.length, 'at most 20 scripts before the editor is usable').toBeLessThanOrEqual(20);
});

test('Speak Urdu and the passage converter still arrive after Card Studio is ready', async ({ page }) => {
  await page.goto('/urdu-card-studio', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.WriteUrduCardStudioApp));
  await expect(page.locator('[data-card-studio] [data-wu-voice-method]').first()).toBeAttached({ timeout: 15000 });
  const order = await page.evaluate(() => performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname).filter(path => [
    '/js/batch-transliteration.js', '/js/voice-input-core.js', '/js/unified-urdu-input.js', '/js/writer-voice-input.js'
  ].includes(path)));
  expect(order).toEqual(LATE);
  // The passage converter wakes up on its panel as before.
  await page.locator('[data-input-mode-option="roman"]').first().click();
  await page.locator('#cardText').fill('aap kaise hain mere dost bohat din ho gaye');
  await expect(page.locator('[data-batch-action]').first()).toBeVisible({ timeout: 10000 });
});
