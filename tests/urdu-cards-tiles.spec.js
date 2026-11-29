const { test, expect } = require('@playwright/test');

// WU-UXR-002 Slice N, tile part (CARD-UX-010): each ready-made card shows its artwork, ♡,
// Make it mine and one Send button. Send opens Send picture · Get link · WhatsApp Status ·
// Instagram. Labels use the page language only; targets are at least 44 px at 360 px wide.
async function openCards(page, route) {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await page.goto(route || '/urdu-cards', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#card-dua-1 [data-urdu-cards-send]')).toBeVisible({ timeout: 15000 });
}

const visibleButtons = (page, selector) => page.locator(selector).evaluate(card =>
  [...card.querySelectorAll('button, a')].filter(node => {
    const box = node.getBoundingClientRect(); const style = getComputedStyle(node);
    return box.width > 0 && box.height > 0 && style.visibility !== 'hidden';
  }).map(node => {
    const box = node.getBoundingClientRect();
    return { text: node.textContent.trim(), width: box.width, height: box.height, font: parseFloat(getComputedStyle(node).fontSize) };
  }));

test('a closed tile shows only ♡, Make it mine and Send, each large enough to tap', async ({ page }) => {
  await openCards(page);
  const buttons = await visibleButtons(page, '#card-dua-1');
  expect(buttons.map(button => button.text)).toEqual(['♡', 'Make it mine', 'Send']);
  for (const button of buttons) {
    expect(button.height, button.text + ' height').toBeGreaterThanOrEqual(44);
    expect(button.width, button.text + ' width').toBeGreaterThanOrEqual(44);
    expect(button.font, button.text + ' font size').toBeGreaterThanOrEqual(14);
  }
  await expect(page.locator('#card-dua-1 [data-urdu-cards-edit]')).toHaveAttribute('aria-label', /Emerald Prayer Light/);
  await expect(page.locator('[data-urdu-cards-format="whatsapp"], [data-urdu-cards-format="card"]')).toHaveCount(0);
});

test('Send opens picture, link, WhatsApp Status and Instagram, and Escape closes it', async ({ page }) => {
  await openCards(page);
  const send = page.locator('#card-dua-1 [data-urdu-cards-send]');
  await expect(send).toHaveAttribute('aria-expanded', 'false');
  await send.click();
  await expect(send).toHaveAttribute('aria-expanded', 'true');
  const sheet = page.locator('#card-dua-1 [data-urdu-cards-send-sheet]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-urdu-cards-image-share="dua-1"]')).toHaveText('Send picture');
  await expect(sheet.locator('[data-urdu-cards-share="dua-1"]')).toHaveText('Get link');
  await expect(sheet.locator('[data-urdu-cards-whatsapp-status="dua-1"]')).toHaveText('WhatsApp Status');
  await expect(sheet.locator('[data-urdu-cards-format="instagram"]')).toHaveText('Instagram');
  for (const item of await visibleButtons(page, '#card-dua-1 [data-urdu-cards-send-sheet]')) {
    expect(item.height, item.text).toBeGreaterThanOrEqual(44);
    expect(item.font, item.text).toBeGreaterThanOrEqual(14);
  }
  // Only one card's panel is open at a time.
  await page.locator('#card-dua-2 [data-urdu-cards-send]').click();
  await expect(sheet).toBeHidden();
  await expect(page.locator('#card-dua-2 [data-urdu-cards-send-sheet]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#card-dua-2 [data-urdu-cards-send-sheet]')).toBeHidden();
  await expect(page.locator('#card-dua-2 [data-urdu-cards-send]')).toBeFocused();
});

test('the Urdu page labels the tile and the Send panel in Urdu only', async ({ page }) => {
  await openCards(page, '/urdu/urdu-cards');
  const buttons = await visibleButtons(page, '#card-dua-1');
  expect(buttons.map(button => button.text)).toEqual(['♡', 'اپنی مرضی سے بنائیں', 'بھیجیں']);
  await page.locator('#card-dua-1 [data-urdu-cards-send]').click();
  const sheet = page.locator('#card-dua-1 [data-urdu-cards-send-sheet]');
  await expect(sheet.locator('[data-urdu-cards-image-share]')).toHaveText('تصویر بھیجیں');
  await expect(sheet.locator('[data-urdu-cards-share]')).toHaveText('لنک بنائیں');
  await expect(sheet.locator('[data-urdu-cards-whatsapp-status]')).toHaveText('واٹس ایپ اسٹیٹس');
  await expect(sheet.locator('[data-urdu-cards-format="instagram"]')).toHaveText('انسٹاگرام');
});
