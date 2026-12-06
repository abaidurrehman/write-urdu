const { test, expect } = require('@playwright/test');

// Basic -> Rich handoffs reached the editor but were never counted as arrived:
// the Rich Editor imported before its handoff module had loaded, so the
// continuation path had no envelope. Both arrival stages must be reported.
test('Basic Writer to Rich Editor reports destination ready and payload restored', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
  await page.route('**/api/events', route => route.fulfill({ status: 202, body: '{}' }));
  await page.route('**/ajax/libs/jquery/**', route => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.jQuery = window.$ = function () { var api = { find: function () { return api; }, append: function () { return api; }, hide: function () { return api; }, show: function () { return api; }, ready: function (fn) { if (typeof fn === "function") fn(); return api; }, on: function () { return api; } }; return api; };'
  }));
  await page.addInitScript(() => {
    window.__paths = [];
    let telemetry;
    Object.defineProperty(window, 'WriteUrduTelemetry', {
      configurable: true,
      get() { return telemetry; },
      set(value) {
        telemetry = new Proxy(value, {
          get(target, key) {
            if (key !== 'trackContinuationPath') return target[key];
            return function (stage, detail) {
              window.__paths.push({ stage, recommendation: detail && detail.recommendationId });
              return target.trackContinuationPath.apply(target, arguments);
            };
          }
        });
      }
    });
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.writeUrduTransliterationControl), null, { timeout: 15000 });
  const editor = page.locator('#transliterateTextarea');
  await editor.fill('یہ ایک لمبی تحریر ہے جسے دستاویز بنانا ہے');
  await editor.dispatchEvent('input');
  const format = page.getByRole('button', { name: /Format this as a document/ }).or(page.getByRole('link', { name: /Format this as a document/ })).first();
  await expect(format).toBeVisible({ timeout: 10000 });
  await Promise.all([page.waitForURL(/urdu-editor/), format.click()]);
  await page.waitForFunction(() => document.body.getAttribute('data-rich-handoff-imported') === 'true', null, { timeout: 15000 });
  const body = page.frameLocator('iframe.tox-edit-area__iframe').first().locator('body');
  await expect(body).toContainText('دستاویز');
  await expect.poll(() => page.evaluate(() => window.__paths.map(p => p.stage)), { timeout: 5000 }).toEqual(expect.arrayContaining(['destination_ready', 'payload_restored']));
  const stages = await page.evaluate(() => window.__paths);
  expect(stages.filter(p => p.stage === 'destination_ready')[0].recommendation).toBe('basic-to-rich');
  expect(await page.evaluate(() => sessionStorage.getItem('write-urdu:workspace-handoff:v2:rich-editor'))).toBeNull();
});
