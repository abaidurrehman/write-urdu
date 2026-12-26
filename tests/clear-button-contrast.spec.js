const { test, expect } = require('@playwright/test');

// The Rich Editor Clear button is red. On phones an older rule gave its label and icon dark red text
// (contrast 1.28:1), so the label could not be read; the computer and Urdu Keyboard versions use white (6.43:1).

const luminance = rgb => {
  const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

for (const path of ['/urdu-editor.html', '/urdu/urdu-editor.html', '/urdu-keyboard.html']) {
  test(`the Clear button label and icon are readable on ${path}`, async ({ page }) => {
    await page.route(/^https?:\/\/(?!127\.0\.0\.1:8765)/, route => route.abort());
    await page.route('**/api/events', route => route.fulfill({ status: 202, body: '{}' }));
    await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 15000 });
    const clear = page.locator('#clear');
    await expect(clear).toBeVisible({ timeout: 15000 });
    // Let the late phone stylesheets settle.
    await page.waitForTimeout(800);
    const colours = await clear.evaluate(button => {
      const style = getComputedStyle(button);
      const icon = button.querySelector('i');
      return { text: style.color, icon: icon ? getComputedStyle(icon).color : style.color, background: style.backgroundColor };
    });
    expect(ratio(colours.text, colours.background), `label ${colours.text} on ${colours.background}`).toBeGreaterThanOrEqual(4.5);
    expect(ratio(colours.icon, colours.background), `icon ${colours.icon} on ${colours.background}`).toBeGreaterThanOrEqual(3);
  });
}
