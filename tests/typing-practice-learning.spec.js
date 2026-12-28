const { test, expect } = require('@playwright/test');

const blockExternal = page => page.route(/^https?:\/\/(?!127\.0\.0\.1(?::\d+)?(?:\/|$))/, route => route.abort());

test('lesson 1 highlights the next key and the Space bar between letters', async ({ page }) => {
  await blockExternal(page);
  await page.goto('/urdu-typing-practice', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.locator('[data-input-mode="phonetic"]').click();

  await expect(page.locator('[data-current-description]')).toContainText('Press Space between letters');
  await expect(page.locator('.phonetic-key.is-next')).toHaveAttribute('data-key', 'a');

  await page.locator('[data-practice-entry]').click();
  await page.keyboard.press('a');
  await expect(page.locator('[data-keyboard-space]')).toHaveClass(/is-next/);
  await expect(page.locator('.phonetic-key.is-next')).toHaveCount(0);

  await page.keyboard.press('Space');
  await expect(page.locator('.phonetic-key.is-next')).toHaveAttribute('data-key', 's');
});

test('shift lesson points at Shift before the shifted key', async ({ page }) => {
  await blockExternal(page);
  await page.goto('/urdu-typing-practice', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.locator('[data-input-mode="phonetic"]').click();
  await page.locator('[data-lesson-id="shift-letters"]').click();
  await expect(page.locator('[data-keyboard-shift]')).toHaveClass(/is-next/);
  await page.locator('[data-keyboard-shift]').click();
  await expect(page.locator('.phonetic-key.is-next')).toHaveAttribute('data-key', 'a');
});

test('practice page explains key layout versus word-level English letters → Urdu', async ({ page }) => {
  await blockExternal(page);
  await page.goto('/urdu-typing-practice', { waitUntil: 'domcontentloaded', timeout: 15000 });
  const note = page.locator('[data-practice-method-note]');
  await expect(note.locator('a[href="/urdu-keyboard"]')).toBeVisible();
  await expect(note.locator('a[href="/roman-urdu-transliteration"]')).toBeVisible();
});

// The page's own typing_practice_started event is not on the server's event
// list, so practice never counted as engagement (0% in the hourly totals).
// Starting a session must record the shared tool engagement exactly once.
test('starting practice records one tool engagement, not on page load alone', async ({ page }) => {
  const names = [];
  await blockExternal(page);
  await page.route('**/api/events', route => {
    const body = route.request().postData() || '';
    (body.match(/"event_name":"([a-z_]+)"/g) || []).forEach(match => names.push(match.slice(14, -1)));
    return route.fulfill({ status: 202, body: '{}' });
  });
  await page.goto('/urdu-typing-practice', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => window.WriteUrduTelemetry && typeof window.WriteUrduTelemetry.flush === 'function');
  await page.locator('[data-input-mode="phonetic"]').click();
  await page.evaluate(() => window.WriteUrduTelemetry.flush(false));
  await page.waitForTimeout(500);
  expect(names).not.toContain('tool_engaged');

  await page.locator('[data-practice-entry]').click();
  await page.keyboard.press('a');
  await page.keyboard.press('Space');
  await page.keyboard.press('s');
  await page.locator('[data-practice-restart]').first().click().catch(() => {});
  await page.locator('[data-practice-entry]').click();
  await page.keyboard.press('a');
  await page.evaluate(() => window.WriteUrduTelemetry.flush(false));
  await expect.poll(() => names.filter(name => name === 'tool_engaged').length, { timeout: 5000 }).toBe(1);
});
