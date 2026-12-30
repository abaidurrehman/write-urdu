const { test, expect, devices } = require('@playwright/test');

// Basic Writer phone copy (2026-12-30). On phones Copy lives in the command toolbar, about 390px above the first line
// of text, with the input-mode row and Google notice in between; once the keyboard opens it is off-screen. 7 days to
// 2026-12-30: 0.42 copies per Urdu success on phones vs 3.7 on desktop. A Copy now sits on the editor's own title
// strip once the box holds text. The strip keeps its height, so the empty box (and the running tap-prompt read) and
// restored drafts see no layout change.

const PHONE = { ...devices['Pixel 7'] };
const TEXT = 'میرا نام احمد ہے';

async function openPage(browser, path, contextOptions, setup) {
  const context = await browser.newContext({ ...contextOptions, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
  await page.route(/\/api\/(events|me)/, route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"available":true,"authenticated":false}' }));
  await page.addInitScript(() => {
    window.__outcomes = [];
    document.addEventListener('write-urdu:outcome', event => window.__outcomes.push(event.detail && event.detail.name));
  });
  if (setup) await setup(page);
  await page.goto(path, { waitUntil: 'load' });
  await page.waitForFunction(() => document.body.getAttribute('data-wu-basic-command-toolbar') === 'true', null, { timeout: 10000 });
  return { context, page };
}

async function write(page, text) {
  await page.locator('#transliterateTextarea').evaluate((element, value) => {
    element.value = value;
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }, text);
}

const stripCopy = page => page.locator('.wu-basic-strip-copy');
const stripHeight = page => page.locator('label[for="transliterateTextarea"]').evaluate(el => Math.round(el.getBoundingClientRect().height));

test('on phones Copy appears on the editor strip once there is text, without moving the editor', async ({ browser }) => {
  const { context, page } = await openPage(browser, '/', PHONE);
  await expect(stripCopy(page)).toBeHidden();
  const emptyHeight = await stripHeight(page);
  // Inside the editor box: the toolbar above already grows its Copy/Preview/Share row once there is text.
  const emptyTop = await page.locator('#transliterateTextarea').evaluate(el => Math.round(el.getBoundingClientRect().top - el.parentElement.getBoundingClientRect().top));

  await write(page, TEXT);
  await expect(stripCopy(page)).toBeVisible();
  expect(await stripHeight(page)).toBe(emptyHeight);
  expect(await page.locator('#transliterateTextarea').evaluate(el => Math.round(el.getBoundingClientRect().top - el.parentElement.getBoundingClientRect().top))).toBe(emptyTop);

  const geometry = await page.evaluate(() => {
    const copy = document.querySelector('.wu-basic-strip-copy').getBoundingClientRect();
    const label = document.querySelector('label[for="transliterateTextarea"]').getBoundingClientRect();
    const area = document.querySelector('#transliterateTextarea').getBoundingClientRect();
    // The tap target is taller than the compact button: it runs into the textarea's top padding.
    const x = copy.left + copy.width / 2;
    const hit = y => { const el = document.elementFromPoint(x, y); return Boolean(el && el.closest('.wu-basic-strip-copy')); };
    return { copyTop: copy.top, copyBottom: copy.bottom, labelTop: label.top, labelBottom: label.bottom, areaTop: area.top, hitAbove: hit(copy.top + copy.height / 2 - 12), hitBelow: hit(copy.top + copy.height / 2 + 18) };
  });
  expect(geometry.copyTop).toBeGreaterThanOrEqual(geometry.labelTop - 1);
  expect(geometry.copyBottom).toBeLessThanOrEqual(geometry.labelBottom + 1);
  expect(geometry.hitAbove).toBe(true);
  expect(geometry.hitBelow).toBe(true);

  await stripCopy(page).click();
  await expect(page.locator('#appNotifications')).toContainText('Urdu text copied to the clipboard.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(TEXT);
  await expect.poll(() => page.evaluate(() => window.__outcomes)).toContain('copy_completed');

  await write(page, '');
  await expect(stripCopy(page)).toBeHidden();
  await context.close();
});

test('on phones the empty box keeps the tap prompt and no Copy', async ({ browser }) => {
  const { context, page } = await openPage(browser, '/', PHONE);
  await expect(page.locator('[data-wu-tap-prompt]')).toBeVisible();
  await expect(stripCopy(page)).toBeHidden();
  await context.close();
});

test('computers keep Copy only in the toolbar', async ({ browser }) => {
  const { context, page } = await openPage(browser, '/', { viewport: { width: 1366, height: 768 } });
  await write(page, TEXT);
  await expect(stripCopy(page)).toBeHidden();
  await context.close();
});

test('the Urdu homepage labels the strip Copy in Urdu', async ({ browser }) => {
  const { context, page } = await openPage(browser, '/urdu/', PHONE);
  await write(page, TEXT);
  await expect(stripCopy(page)).toBeVisible();
  await expect(stripCopy(page)).toContainText('کاپی');
  await context.close();
});
