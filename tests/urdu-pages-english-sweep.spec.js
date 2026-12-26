const { test, expect } = require('@playwright/test');

// Live scan of the Urdu pages on 26 Dec 2026 still found English that people see or hear on /urdu/, the Urdu Keyboard,
// Card Studio and Voice Typing. Brand and key names (Word, PDF, WhatsApp, Space) and Roman Urdu examples stay.

const PAGES = [
  {
    path: '/urdu/',
    text: ['Sign in', '0 words', '0 characters'],
    labels: ['Basic Writer controls', 'Publish to the community', 'Write Urdu home', 'English-to-Urdu typing walkthrough with Urdu captions']
  },
  {
    path: '/urdu/urdu-keyboard.html',
    text: ['Sign in', 'Create QR Code', '0 words', '0 characters'],
    labels: ['Publish to the community', 'Writing tools', 'Write Urdu home']
  },
  {
    path: '/urdu/urdu-card-studio.html',
    text: ['Sign in', 'Saved only on this device', 'Compare your Urdu text across many card designs first', 'Browse ready-made Urdu cards for dua', 'Make Nikah, Mehndi, Baraat and Walima invitations'],
    labels: ['Card creation steps', 'Studio detail level', 'Card controls', 'Input mode', 'Text actions', 'e.g. Unknown', 'Editable card preview', 'Urdu Card Studio walkthrough with Urdu captions', 'Write Urdu home']
  },
  {
    path: '/urdu/tools/urdu-voice-typing.html',
    text: ['Sign in', 'Publish to Urdu Writers'],
    labels: ['Voice typing highlights', 'Voice typing example', 'Publish to the community', 'Using Urdu voice typing', 'Urdu voice typing walkthrough with Urdu captions', 'Write Urdu home']
  }
];

for (const page of PAGES) {
  test(`${page.path} shows and announces no leftover English`, async ({ page: browser }) => {
    await browser.route(/^https?:\/\/(?!127\.0\.0\.1:8765)/, route => route.abort());
    await browser.route('**/api/events', route => route.fulfill({ status: 202, body: '{}' }));
    // Signed out, with accounts available, so the header shows its sign-in link.
    await browser.route('**/api/me', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ available: true, authenticated: false }) }));
    await browser.goto(page.path, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await expect(browser.locator('[data-wu-sign-in]').first()).toBeAttached({ timeout: 15000 });
    await browser.waitForTimeout(2500);

    const seen = await browser.evaluate(({ text, labels }) => {
      const visibleText = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const el = node.parentElement;
        if (!el || !el.getClientRects().length || el.closest('script, style, .tox')) continue;
        const style = getComputedStyle(el);
        if (style.visibility === 'hidden' || style.display === 'none') continue;
        visibleText.push(node.textContent.replace(/\s+/g, ' '));
      }
      const all = visibleText.join('\n');
      const attrs = [];
      document.querySelectorAll('[aria-label], [placeholder]').forEach(el => {
        attrs.push(el.getAttribute('aria-label') || '', el.getAttribute('placeholder') || '');
      });
      return {
        text: text.filter(item => all.includes(item)),
        labels: labels.filter(item => attrs.some(value => value.includes(item)))
      };
    }, page);

    expect(seen.text, 'visible English').toEqual([]);
    expect(seen.labels, 'English labels').toEqual([]);
  });
}

test('the English Card Studio and header keep their English', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:8765)/, route => route.abort());
  await page.route('**/api/events', route => route.fulfill({ status: 202, body: '{}' }));
  await page.route('**/api/me', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ available: true, authenticated: false }) }));
  await page.goto('/urdu-card-studio.html', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await expect(page.locator('[data-wu-sign-in]').first()).toHaveText('Sign in', { timeout: 15000 });
  await expect(page.locator('[data-card-stepper]')).toHaveAttribute('aria-label', 'Card creation steps');
});
