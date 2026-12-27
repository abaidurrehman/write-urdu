const { test, expect, devices } = require('@playwright/test');

// Phone tap prompt (2026-12-27 test). On phones 64% of Basic Writer visitors
// never type, and almost everyone who taps the box does. The empty box now
// carries a clear "Tap here to write" prompt that never intercepts the tap and
// hides as soon as the box is focused or holds text. Desktop is unchanged.

const PHONE = { ...devices['Pixel 7'] };

async function openPage(browser, path, contextOptions, setup) {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
  await page.route(/\/api\/(events|me)/, route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"available":true,"authenticated":false}' }));
  if (setup) await setup(page);
  await page.goto(path, { waitUntil: 'load' });
  return { context, page };
}

const prompt = page => page.locator('[data-wu-tap-prompt]');

test.describe('phone tap prompt', () => {
  for (const [label, size] of [['360px', { width: 360, height: 640 }], ['390px', { width: 390, height: 664 }], ['412px', { width: 412, height: 839 }]]) {
    test(`shows over the empty box at ${label} and a tap reaches the textarea`, async ({ browser }) => {
      const { context, page } = await openPage(browser, '/', { ...PHONE, viewport: size });
      await expect(prompt(page)).toBeVisible();
      await expect(prompt(page)).toContainText('Tap here to write');
      await expect(prompt(page)).toContainText('mera khayal hai');

      const box = await prompt(page).boundingBox();
      const area = await page.locator('#transliterateTextarea').boundingBox();
      expect(box.y).toBeGreaterThanOrEqual(area.y - 1);
      expect(box.y + box.height).toBeLessThanOrEqual(area.y + area.height + 1);
      expect(await prompt(page).evaluate(el => getComputedStyle(el).pointerEvents)).toBe('none');
      expect(await page.locator('#transliterateTextarea').evaluate(el => getComputedStyle(el, '::placeholder').color)).toBe('rgba(0, 0, 0, 0)');

      await page.locator('#transliterateTextarea').scrollIntoViewIfNeeded();
      const target = await prompt(page).boundingBox();
      await page.touchscreen.tap(target.x + target.width / 2, target.y + target.height / 2);
      await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.id)).toBe('transliterateTextarea');
      await expect(prompt(page)).toBeHidden();
      await context.close();
    });
  }

  test('stays hidden while the box holds text and returns when emptied and left', async ({ browser }) => {
    const { context, page } = await openPage(browser, '/', PHONE);
    await expect(prompt(page)).toBeVisible();
    await page.locator('#transliterateTextarea').focus();
    await page.locator('#transliterateTextarea').fill('میرا');
    await page.evaluate(() => document.activeElement.blur());
    await expect(prompt(page)).toBeHidden();
    await page.locator('#transliterateTextarea').fill('');
    await page.evaluate(() => document.activeElement.blur());
    await expect(prompt(page)).toBeVisible();
    await context.close();
  });

  test('hides when text arrives without a typing event (restored draft or handoff)', async ({ browser }) => {
    const { context, page } = await openPage(browser, '/', PHONE);
    await expect(prompt(page)).toBeVisible();
    await page.evaluate(() => { document.getElementById('transliterateTextarea').value = 'پرانا مسودہ'; });
    await expect(prompt(page)).toBeHidden({ timeout: 3000 });
    await context.close();
  });

  test('direct mode swaps the example line for the keyboard hint', async ({ browser }) => {
    const { context, page } = await openPage(browser, '/', PHONE);
    await expect(prompt(page)).toBeVisible();
    await page.evaluate(() => {
      const area = document.getElementById('transliterateTextarea');
      area.dataset.inputMode = 'direct';
      area.dispatchEvent(new CustomEvent('write-urdu:input-mode-change', { bubbles: true, detail: { mode: 'direct' } }));
    });
    await expect(prompt(page)).toContainText('Urdu keyboard');
    await expect(prompt(page)).not.toContainText('mera khayal hai');
    await context.close();
  });

  test('Urdu homepage shows the Urdu prompt', async ({ browser }) => {
    const { context, page } = await openPage(browser, '/urdu/', PHONE);
    await expect(prompt(page)).toBeVisible();
    await expect(prompt(page)).toContainText('لکھنے کے لیے یہاں ٹیپ کریں');
    await expect(prompt(page)).not.toContainText('Tap here');
    await context.close();
  });

  test('desktop never shows the prompt', async ({ browser }) => {
    const { context, page } = await openPage(browser, '/', { viewport: { width: 1366, height: 768 } });
    await page.waitForTimeout(1500);
    await expect(prompt(page)).toBeHidden();
    expect(await page.locator('#transliterateTextarea').evaluate(el => el.classList.contains('wu-tap-prompt-active'))).toBe(false);
    await context.close();
  });
});
