const { test, expect } = require('@playwright/test');

// WU-UXR-002 Slice O, Card Studio on phones (CARD-UX-001, 008). D-UX2-1 approved for phones only on 2026-12-25.
// On phones the card preview stays in view at the top, the size switcher lives in the Format step, and a
// finish row at the bottom keeps Download and Publish & Share one tap away, with everything else under More.

async function openStudio(page, path = '/urdu-card-studio') {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
  await page.route('**/api/events', route => route.fulfill({ status: 204, body: '' }));
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.WriteUrduCardStudioApp && window.WriteUrduCardStudioUi && document.querySelector('[data-card-built-in-library]') && document.querySelector('[data-card-action="publish"]')), null, { timeout: 15000 });
  await page.waitForTimeout(400);
}

// Share of the canvas that is on screen and not covered by the fixed bars at the bottom.
const canvasVisibleShare = page => page.evaluate(() => {
  const canvas = document.querySelector('#cardCanvas').getBoundingClientRect();
  let bottom = innerHeight;
  document.querySelectorAll('[data-card-mobile-stepbar], [data-card-finish-row]').forEach(bar => {
    const rect = bar.getBoundingClientRect();
    if (rect.height && getComputedStyle(bar).display !== 'none') bottom = Math.min(bottom, rect.top);
  });
  const visible = Math.max(0, Math.min(canvas.bottom, bottom) - Math.max(canvas.top, 0));
  return canvas.height ? visible / canvas.height : 0;
});

const onScreen = (page, selector) => page.evaluate(sel => {
  const el = [...document.querySelectorAll(sel)].find(node => node.getClientRects().length > 0);
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > innerHeight || rect.left < 0 || rect.right > innerWidth) return false;
  const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
  return Boolean(hit && (hit === el || el.contains(hit)));
}, selector);

test.describe('phones', () => {
  test.beforeEach(({ isMobile }) => test.skip(!isMobile, 'phone layout'));
  test.use({ viewport: { width: 360, height: 780 } });

  test('Download and Publish & Share are on screen without scrolling', async ({ page }) => {
    await openStudio(page);
    await expect(page.locator('[data-card-finish-row]')).toBeVisible();
    expect(await onScreen(page, '[data-card-finish-row] [data-card-action="download"]')).toBe(true);
    expect(await onScreen(page, '[data-card-finish-row] [data-card-action="publish"]')).toBe(true);
    // Still on screen after scrolling to the bottom of the workspace.
    await page.evaluate(() => document.querySelector('[data-card-status]').scrollIntoView({ block: 'center' }));
    expect(await onScreen(page, '[data-card-finish-row] [data-card-action="download"]')).toBe(true);
  });

  test('More holds the other actions and closes again', async ({ page }) => {
    await openStudio(page);
    const more = page.locator('[data-card-more-toggle]');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    for (const selector of ['[data-card-ui-action="undo"]', '[data-card-action="reset"]', '[data-card-action="share"]', '[data-card-action="publish-community"]', 'a[href="/urdu-templates"]']) {
      await expect(page.locator('[data-card-finish-row] ' + selector).first(), selector + ' waits under More').toBeHidden();
    }
    await more.tap();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    // Send picture is shown only where the browser can share files, so it is checked only when present.
    for (const selector of ['[data-card-ui-action="undo"]', '[data-card-ui-action="redo"]', '[data-card-action="reset"]', '[data-card-action="share"]:not([hidden])', '[data-card-action="publish-community"]', 'a[href="/urdu-templates"]']) {
      if (selector.includes(':not([hidden])') && !(await page.locator('[data-card-finish-row] ' + selector).count())) continue;
      await expect(page.locator('[data-card-finish-row] ' + selector).first(), selector + ' shows under More').toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('[data-card-finish-row] [data-card-action="reset"]')).toBeHidden();
  });

  test('the card and the text box come before the size switcher and toolbars', async ({ page }) => {
    await openStudio(page);
    const layout = await page.evaluate(() => {
      const top = sel => { const el = document.querySelector(sel); return el && el.getClientRects().length ? el.getBoundingClientRect().top + scrollY : null; };
      return { canvas: top('#cardCanvas'), canvasBottom: document.querySelector('#cardCanvas').getBoundingClientRect().bottom + scrollY, text: top('#cardText'), formats: top('[data-create-format-continuity]'), vh: innerHeight };
    });
    expect(layout.canvasBottom, 'whole card on the first screen').toBeLessThanOrEqual(layout.vh);
    expect(layout.text, 'text box within the first two screens').toBeLessThan(layout.vh * 2);
    expect(layout.formats, 'size switcher waits for the Format step').toBeNull();
    await page.locator('#cardText').fill('میرا نام');
    await page.locator('[data-card-mobile-stepbar] [data-card-step="format"]').tap();
    await expect(page.locator('[data-card-step-panel][data-card-step="format"] [data-create-format-continuity]')).toBeVisible();
  });

  test('tapping Content shows the text box below the card, not behind it', async ({ page }) => {
    await openStudio(page);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.locator('[data-card-mobile-stepbar] [data-card-step="content"]').tap();
    // A smooth scroll from the bottom of the page takes a moment; wait until it settles.
    const read = () => page.evaluate(() => ({ y: scrollY, field: document.querySelector('#cardText').getBoundingClientRect().top, preview: document.querySelector('.card-studio-preview').getBoundingClientRect().bottom }));
    await page.waitForTimeout(600);
    let r = await read();
    // The step scroll is corrected once the sticky card is re-measured, so wait until it has been still for 800 ms.
    for (let i = 0, still = 0; i < 40 && still < 4; i++) { await page.waitForTimeout(200); const next = await read(); still = next.y === r.y ? still + 1 : 0; r = next; }
    expect(r.field).toBeGreaterThanOrEqual(r.preview - 1);
    expect(r.field).toBeLessThan(780 - 120);
  });

  test('at least 60% of the card stays visible after template, font and background taps', async ({ page }) => {
    await openStudio(page);
    await page.locator('#cardText').fill('میرا نام');
    await page.locator('[data-card-mobile-stepbar] [data-card-step="format"]').tap();
    await page.waitForTimeout(700);
    const template = page.locator('[data-card-templates] [data-card-template]').nth(2);
    await template.scrollIntoViewIfNeeded();
    await template.tap();
    await page.waitForTimeout(400);
    expect(await canvasVisibleShare(page), 'after a template tap').toBeGreaterThanOrEqual(0.6);
    await page.locator('[data-card-mobile-stepbar] [data-card-step="style"]').tap();
    await page.waitForTimeout(700);
    await page.locator('#cardFont').scrollIntoViewIfNeeded();
    await page.locator('#cardFont').selectOption({ index: 1 });
    await page.waitForTimeout(300);
    expect(await canvasVisibleShare(page), 'after a font change').toBeGreaterThanOrEqual(0.6);
    await page.locator('#cardBackgroundType').scrollIntoViewIfNeeded();
    await page.locator('#cardBackgroundType').selectOption('solid');
    await page.waitForTimeout(300);
    expect(await canvasVisibleShare(page), 'after a background change').toBeGreaterThanOrEqual(0.6);
  });

  // Headless browsers have no on-screen keyboard, so this shrinks the visual viewport the way an open keyboard does.
  const keyboard = (page, open) => page.evaluate(isOpen => {
    const height = isOpen ? Math.round(innerHeight * 0.55) : innerHeight;
    Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: () => height });
    window.visualViewport.dispatchEvent(new Event('resize'));
  }, open);

  test('with the keyboard open over the text box, the card shrinks and the bottom bars step aside', async ({ page }) => {
    await openStudio(page);
    const before = await page.evaluate(() => document.querySelector('.card-studio-preview').getBoundingClientRect().height);
    await page.locator('#cardText').focus();
    await expect(page.locator('[data-card-finish-row]'), 'focus alone keeps the bars').toBeVisible();
    await keyboard(page, true);
    await expect(page.locator('[data-card-studio]')).toHaveAttribute('data-card-phone-typing', 'true');
    await expect(page.locator('[data-card-finish-row]')).toBeHidden();
    await expect(page.locator('[data-card-mobile-stepbar]')).toBeHidden();
    const during = await page.evaluate(() => document.querySelector('.card-studio-preview').getBoundingClientRect().height);
    expect(during).toBeLessThan(before);
    // Closing the keyboard (Android back button) brings the bars back while the field keeps focus.
    await keyboard(page, false);
    await expect(page.locator('[data-card-finish-row]')).toBeVisible();
    await expect(page.locator('[data-card-mobile-stepbar]')).toBeVisible();
  });

  test('no sideways scrolling', async ({ page }) => {
    await openStudio(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('[data-card-more-toggle]').tap();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test('the Urdu page labels More in Urdu', async ({ page }) => {
    await openStudio(page, '/urdu/urdu-card-studio');
    await expect(page.locator('[data-card-more-toggle]')).toHaveText(/مزید/);
  });

  test('the Instagram maker keeps its own layout (still locked)', async ({ page }) => {
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
    await page.goto('/urdu-card-studio?social=instagram', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.WriteUrduCardStudioUi), null, { timeout: 15000 });
    await page.waitForTimeout(600);
    await expect(page.locator('[data-card-finish-row]')).toHaveCount(0);
  });
});

// Short phones (iPhone 13 and Galaxy S9+ browser heights, iPhone SE 3rd gen). On first load the whole card sits
// above the finish row, and the title, steps and Quick/Advanced choice stay on screen.
for (const size of [{ width: 390, height: 664 }, { width: 360, height: 640 }, { width: 375, height: 667 }]) {
  test.describe(`short phone ${size.width}x${size.height}`, () => {
    test.beforeEach(({ isMobile }) => test.skip(!isMobile, 'phone layout'));
    test.use({ viewport: size });

    test('the whole card is above the finish row on first load', async ({ page }) => {
      await openStudio(page);
      const m = await page.evaluate(() => {
        const box = sel => document.querySelector(sel).getBoundingClientRect();
        return { canvas: box('#cardCanvas'), finish: box('[data-card-finish-row]'), title: box('.card-studio-topbar h1'), quick: box('[data-card-ui-mode="quick"]'), advanced: box('[data-card-ui-mode="advanced"]') };
      });
      expect(m.canvas.bottom, 'card bottom clears the finish row').toBeLessThanOrEqual(m.finish.top);
      expect(m.canvas.height, 'card stays a usable size').toBeGreaterThanOrEqual(180);
      expect(m.title.height).toBeGreaterThan(0);
      expect(m.quick.height).toBeGreaterThan(0);
      expect(m.advanced.height).toBeGreaterThan(0);
      expect(await onScreen(page, '.card-studio-stepper [data-card-step="content"]')).toBe(true);
    });
  });
}

test('computers keep the toolbar at the top and the size switcher above the studio', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop layout');
  await openStudio(page);
  await expect(page.locator('[data-card-finish-row]')).toHaveCount(0);
  await expect(page.locator('[data-card-more-toggle]')).toHaveCount(0);
  await expect(page.locator('.card-studio-topbar .card-studio-top-actions [data-card-action="download"]')).toBeVisible();
  await expect(page.locator('[data-card-studio] > [data-create-format-continuity]')).toBeVisible();
});
