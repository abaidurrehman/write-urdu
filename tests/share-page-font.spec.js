const { test, expect } = require('@playwright/test');

// WU-UXR-002 Slice P2 (CARD-UX-036): a shared card's Urdu words render in Noto Nastaliq Urdu from
// this site, with every third-party request blocked (as the recipient page's CSP does).
function recipientFixture() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/css/share-page.css"></head>
  <body><main class="share-shell"><p class="share-urdu" lang="ur" dir="rtl" data-share-public-text>آپ سب کو جمعہ مبارک۔ اللہ آپ کو ہمیشہ خوش رکھے۔</p></main></body></html>`;
}

test('the shared card page loads the self-hosted Nastaliq font for its Urdu words', async ({ page }) => {
  const fontResponses = [];
  page.on('response', response => { if (/\/fonts\/.+\.woff2$/.test(response.url())) fontResponses.push(response.status()); });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
  await page.route('**/s/Ab12Cd34', route => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: recipientFixture() }));
  await page.goto('/s/Ab12Cd34');
  await expect.poll(() => page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter(face => face.family.replace(/"/g, '') === 'Noto Nastaliq Urdu' && face.status === 'loaded').length;
  }), { timeout: 15000 }).toBeGreaterThan(0);
  expect(fontResponses).toContain(200);
  expect(await page.evaluate(() => document.fonts.check('32px "Noto Nastaliq Urdu"', 'جمعہ'))).toBe(true);
});
