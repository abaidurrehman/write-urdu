const { test, expect } = require('@playwright/test');

// WU-UXR-002 Slice O (WhatsApp Status maker only, D-UX2-1 narrow approval
// 2026-12-06). On phones the maker showed the ready-made status browser and
// the format switcher before the text box (#cardText at y≈2936 on 393 px).
// Production (30 days): mobile 64 visits → 8 exports (0.125) vs Instagram
// mobile 0.628. Phones now get the writing workspace first; desktop unchanged.
async function open(page) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
  await page.goto('/urdu-whatsapp-status-maker', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.WriteUrduSocialDirectApp), null, { timeout: 15000 });
  await page.waitForTimeout(800);
}

const order = page => page.evaluate(() => {
  const main = document.querySelector('main');
  const pick = selector => [...main.children].findIndex(child => child.matches(selector));
  return {
    workspace: pick('[data-social-direct-workspace]'),
    discovery: pick('[data-whatsapp-status-discovery]'),
    formats: pick('[data-create-format-continuity]'),
    guidance: pick('.social-maker-guidance')
  };
});

test('phones see the WhatsApp text box before the ready-made browser and format switcher', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'phone layout');
  await open(page);
  const positions = await order(page);
  expect(positions.workspace).toBeGreaterThanOrEqual(0);
  expect(positions.workspace, 'workspace comes before ready-made statuses in DOM order (keyboard and screen readers follow it)').toBeLessThan(positions.discovery);
  if (positions.formats >= 0) expect(positions.workspace).toBeLessThan(positions.formats);
  expect(positions.discovery).toBeLessThan(positions.guidance);
  const textTop = await page.locator('#cardText').evaluate(element => element.getBoundingClientRect().top + window.scrollY);
  expect(textTop, 'text box is within about one screen of the top').toBeLessThan(1100);
  await expect(page.locator('[data-whatsapp-status-discovery]')).toBeVisible();
});

test('desktop keeps the existing WhatsApp maker order', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'desktop layout');
  await open(page);
  const positions = await order(page);
  expect(positions.discovery).toBeLessThan(positions.workspace);
  if (positions.formats >= 0) expect(positions.formats).toBeLessThan(positions.workspace);
});

test('crossing the phone breakpoint moves the workspace and back without losing text', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'resizes a desktop window');
  await open(page);
  await page.locator('#cardText').fill('سلام');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => { const p = await order(page); return p.workspace < p.discovery; }).toBe(true);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(async () => { const p = await order(page); return p.discovery < p.workspace; }).toBe(true);
  await expect(page.locator('#cardText')).toHaveValue('سلام');
});
