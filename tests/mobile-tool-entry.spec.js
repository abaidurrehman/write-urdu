const { test, expect } = require('@playwright/test');

// On phones, five tools put their first control one to four screens below the
// introduction. Each intro now carries a mobile-only shortcut that lands the
// writer on that control. Desktop layouts are unchanged.
const PAGES = [
  { path: '/qr-code-generator', href: '#qrType', label: 'Create my QR code' },
  { path: '/tools/urdu-voice-typing', href: '#voice-control-title', label: 'Speak Urdu now', control: '[data-voice-start]' },
  { path: '/urdu-typing-practice', href: '#practice-workspace-title', label: 'Start practising', control: '.practice-control-bar' },
  { path: '/urdu-text-cleaner', href: '#cleanerSource', label: 'Paste text to clean' },
  { path: '/urdu-name-art-maker', href: '#nameArtText', label: 'Type your name' }
];

async function labelContrast(jump) {
  // Contrast ratio between the shortcut's text and its own background (WCAG).
  return jump.evaluate((el) => {
    const parse = (value) => (value.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const luminance = ([r, g, b]) => {
      const channel = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    };
    const style = getComputedStyle(el);
    const a = luminance(parse(style.color));
    const b = luminance(parse(style.backgroundColor));
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
}

async function open(page, path) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
  await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 15000 });
}

for (const item of PAGES) {
  test(`${item.path} offers a first-screen shortcut to its first control on phones only`, async ({ page }, testInfo) => {
    await open(page, item.path);
    const jump = page.locator('.wu-mobile-jump');
    await expect(jump).toHaveAttribute('href', item.href);
    if (!testInfo.project.name.includes('mobile')) {
      await expect(jump).toBeHidden();
      return;
    }
    await expect(jump).toBeVisible();
    await expect(jump).toContainText(item.label);
    // Production Dec 2026: the v2 shell link colour made this label green on
    // a green button, so the shortcut read as a blank bar.
    expect(await labelContrast(jump)).toBeGreaterThanOrEqual(4.5);
    const box = await jump.boundingBox();
    const viewport = page.viewportSize();
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await jump.click();
    const control = page.locator(item.control || item.href).first();
    await expect.poll(async () => {
      const rect = await control.boundingBox();
      return rect && rect.y >= 60 && rect.y < viewport.height;
    }, { timeout: 3000 }).toBe(true);
  });
}

test('the Urdu voice typing page shows the shortcut in Urdu', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'mobile-only control');
  await open(page, '/urdu/tools/urdu-voice-typing');
  await expect(page.locator('.wu-mobile-jump')).toHaveText('ابھی اردو بولیں');
  expect(await labelContrast(page.locator('.wu-mobile-jump'))).toBeGreaterThanOrEqual(4.5);
});
