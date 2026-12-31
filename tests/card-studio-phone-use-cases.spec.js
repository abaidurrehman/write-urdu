const { test, expect } = require('@playwright/test');

// WU-UXR-002 follow-up to Slice O (prepared 2026-12-30, ships only if the ~2027-01-08 phone read confirms the gap).
// On phones the "What are you making?" starting points live in step 2 (Format), below the sticky card and the size
// switcher, starting at y≈866 behind the finish row. Phones recorded no ready-made pick on any day from 12-19 to
// 12-30 (116 visits); computers pick them about 0.49 times per visit. A compact row of the same five starting points
// now sits right above the text box in the Content step on phones, in the gap Content already leaves under the card. Each chip presses the real tile, so presets, undo, the selected
// state and template_used behave exactly as before.

async function openStudio(page, events, path = '/urdu-card-studio') {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
  await page.route('**/api/events', route => {
    try {
      const body = JSON.parse(route.request().postData() || '{}');
      (body.events || [body]).forEach(event => events.push(event.event_name || event.name));
    } catch (error) { /* ignore */ }
    return route.fulfill({ status: 204, body: '' });
  });
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.WriteUrduCardStudioApp && window.WriteUrduCardStudioUi && document.querySelector('[data-card-built-in-library]') && document.querySelector('[data-card-action="publish"]')), null, { timeout: 15000 });
  await page.waitForTimeout(400);
}

const chips = page => page.locator('[data-card-use-case-shortcut]');

// Top of the fixed finish row / step bar, whichever is higher: anything below it is covered.
const coveredFrom = page => page.evaluate(() => {
  let bottom = innerHeight;
  document.querySelectorAll('[data-card-mobile-stepbar], [data-card-finish-row]').forEach(bar => {
    const rect = bar.getBoundingClientRect();
    if (rect.height && getComputedStyle(bar).display !== 'none') bottom = Math.min(bottom, rect.top);
  });
  return bottom;
});

// The person reaches the Content step the way Slice O expects: from anywhere, a tap on Content in the step bar.
async function reachContent(page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.locator('[data-card-mobile-stepbar] [data-card-step="content"]').tap();
  const read = () => page.evaluate(() => scrollY);
  await page.waitForTimeout(600);
  let y = await read();
  // The step scroll is corrected once the sticky card is re-measured, so wait until it has been still for 800 ms.
  for (let i = 0, still = 0; i < 40 && still < 4; i++) { await page.waitForTimeout(200); const next = await read(); still = next === y ? still + 1 : 0; y = next; }
}

test.describe('phones', () => {
  test.beforeEach(({ isMobile }) => test.skip(!isMobile, 'phone layout'));

  for (const size of [{ width: 360, height: 780 }, { width: 412, height: 839 }]) {
    test(`the starting points are on the first screen of the Content step at ${size.width}px`, async ({ page }) => {
      await page.setViewportSize(size);
      await openStudio(page, []);
      await expect(chips(page)).toHaveCount(5);
      await reachContent(page);
      const limit = await coveredFrom(page);
      const previewBottom = await page.locator('.card-studio-preview').evaluate(el => el.getBoundingClientRect().bottom);
      const boxes = await chips(page).evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()).map(r => ({ top: r.top, bottom: r.bottom, height: r.height })));
      // The row may scroll sideways, but it sits below the sticky card, above the fixed bars, at tap size.
      expect(boxes[0].top).toBeGreaterThanOrEqual(previewBottom - 1);
      expect(boxes[0].bottom).toBeLessThanOrEqual(limit);
      boxes.forEach(box => expect(box.height).toBeGreaterThanOrEqual(40));
      // The text box still starts above the fixed bars, so writing stays one tap away.
      const fieldTop = await page.locator('#cardText').evaluate(el => el.getBoundingClientRect().top);
      expect(fieldTop).toBeLessThan(limit - 40);
    });
  }

  test('a chip applies the same starting point as the Format tile and counts as a ready-made pick', async ({ page }) => {
    const events = [];
    await openStudio(page, events);
    await page.locator('[data-card-use-case-shortcut="story"]').click();
    await expect.poll(() => page.evaluate(() => window.WriteUrduCardStudioApp.getState().useCase)).toBe('story');
    await expect(page.locator('[data-card-use-case="story"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-card-use-case-shortcut="story"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-card-use-case-shortcut="quote"]')).toHaveAttribute('aria-pressed', 'false');
    await page.evaluate(() => window.WriteUrduTelemetry && window.WriteUrduTelemetry.flush(true));
    await expect.poll(() => events.filter(name => name === 'template_used').length).toBe(1);

    // Picking in the Format step keeps the chips in step.
    await page.locator('[data-card-step="format"]:visible').first().click();
    await page.locator('[data-card-use-case="greeting"]').click();
    await expect(page.locator('[data-card-use-case-shortcut="greeting"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-card-use-case-shortcut="story"]')).toHaveAttribute('aria-pressed', 'false');
  });

  test('the Urdu page labels the starting points in Urdu', async ({ page }) => {
    await openStudio(page, [], '/urdu/urdu-card-studio');
    await expect(page.locator('[data-card-use-case-shortcuts]')).toContainText('آپ کیا بنا رہے ہیں؟');
    await expect(page.locator('[data-card-use-case-shortcut="quote"]')).toHaveText('اقتباس / شاعری');
  });
});

test('computers keep the starting points in the Format step only', async ({ page, isMobile }) => {
  test.skip(isMobile, 'computer layout');
  await openStudio(page, []);
  await expect(page.locator('[data-card-use-case-shortcuts]')).toBeHidden();
});
