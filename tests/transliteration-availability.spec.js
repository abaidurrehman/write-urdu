const { test, expect } = require('@playwright/test');

// Word-by-word conversion loads one JSONP script per word from Google Input
// Tools. The Google control reports itself ready even when those requests fail,
// so the input-mode alert must make a failed conversion visible and clear it
// once a later request succeeds, without moving the editor the writer is in.
async function openWriter(page, provider, { noticeSeen = true } = {}) {
  // These tests are about provider health. The one-time Google typing notice
  // shares the same alert, so mark it as already seen unless a test covers it.
  if (noticeSeen) await page.addInitScript(() => { try { localStorage.setItem('write-urdu:google-typing-notice:v1', 'seen'); } catch (error) { /* storage unavailable */ } });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:8765)/, route => route.abort());
  await page.route(/www\.google\.com\/inputtools\/request/, route => {
    provider.requests = (provider.requests || 0) + 1;
    if (!provider.available) return route.abort();
    const url = route.request().url();
    const callback = decodeURIComponent((url.match(/[?&]cb=([^&]+)/) || [])[1] || '');
    const word = decodeURIComponent((url.match(/[?&]text=([^&]+)/) || [])[1] || '');
    return route.fulfill({
      contentType: 'application/javascript',
      body: `${callback}(["SUCCESS",[[${JSON.stringify(word)},["اردو"]]]])`
    });
  });
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => Boolean(window.writeUrduTransliterationReady), null, { timeout: 15000 });
  const editor = page.locator('#transliterateTextarea');
  await editor.click();
  return editor;
}

const editorTop = editor => editor.evaluate(element => element.getBoundingClientRect().top);
const alertFor = page => page.locator('[data-input-mode-control] [data-input-mode-alert]').first();

test('a failed word conversion is announced, then cleared when conversion recovers, without moving the editor', async ({ page }) => {
  const provider = { available: false };
  const editor = await openWriter(page, provider);
  const alert = alertFor(page);

  await page.keyboard.type('m');
  const beforeFailure = await editorTop(editor);
  await page.keyboard.type('era ');
  await expect(alert).toBeVisible();
  await expect(alert).toHaveAttribute('data-input-mode-alert-state', 'unavailable');
  await expect(alert).toContainText('Urdu conversion is not responding');
  await expect(alert.locator('[data-input-mode-alert-action]')).toHaveText('Type Urdu directly');
  expect(Math.abs((await editorTop(editor)) - beforeFailure)).toBeLessThanOrEqual(1);
  await expect(editor).toHaveValue('mera ');

  provider.available = true;
  // The Google control backs off briefly after a failed request.
  await page.waitForTimeout(5000);
  await editor.focus();
  await page.keyboard.type('khayal');
  const beforeRecovery = await editorTop(editor);
  await page.keyboard.type(' ');
  await expect(alert).toBeHidden();
  await expect(editor).toHaveValue(/اردو/);
  expect(Math.abs((await editorTop(editor)) - beforeRecovery)).toBeLessThanOrEqual(1);
});

test('the unavailable notice offers direct Urdu typing', async ({ page }) => {
  const editor = await openWriter(page, { available: false });
  const alert = alertFor(page);
  await page.keyboard.type('mera ');
  await expect(alert).toHaveAttribute('data-input-mode-alert-state', 'unavailable');
  await alert.locator('[data-input-mode-alert-action]').click();
  await expect(page.locator('[data-input-mode-control]').first()).toHaveAttribute('data-input-mode', 'direct');
  await expect(alert).toHaveAttribute('data-input-mode-alert-state', 'direct');
  await expect(alert).toContainText('English-letter conversion is off');
  await expect(editor).toHaveValue('mera ');
});

test('passage conversion shares provider health with the word-by-word notice', async ({ page }) => {
  await openWriter(page, { available: true });
  const alert = alertFor(page);
  await page.evaluate(() => document.dispatchEvent(new CustomEvent('write-urdu:transliteration-status', { detail: { available: false } })));
  await expect(alert).toHaveAttribute('data-input-mode-alert-state', 'unavailable');
  await expect(alert).toBeVisible();
  await page.evaluate(() => document.dispatchEvent(new CustomEvent('write-urdu:transliteration-status', { detail: { available: true } })));
  await expect(alert).toBeHidden();
});

test('focusing the editor explains that words go to Google before any word is sent, once per browser', async ({ page }) => {
  const provider = { available: true };
  const editor = await openWriter(page, provider, { noticeSeen: false });
  const alert = alertFor(page);

  // The writer has only focused the editor: the notice is already there and
  // nothing has been sent, so it never interrupts the first word.
  await expect(alert).toBeVisible();
  await expect(alert).toHaveAttribute('data-input-mode-alert-state', 'privacy');
  await expect(alert).toContainText(/word is sent to Google/i);
  expect(provider.requests || 0, 'no word was sent before the notice').toBe(0);

  // Phones get one compact line with only "Got it"; wider screens get the
  // full notice with the direct-typing choice.
  const phone = (page.viewportSize() || { width: 1280 }).width < 600;
  if (phone) {
    await expect(alert).toHaveAttribute('data-input-mode-alert-compact', '');
    await expect(alert.locator('[data-input-mode-alert-action]')).toBeHidden();
    await expect(alert.locator('[data-input-mode-alert-dismiss]')).toBeVisible();
    const lines = await alert.evaluate(node => Math.round(node.getBoundingClientRect().height));
    expect(lines, 'the phone notice stays compact').toBeLessThanOrEqual(60);
  } else {
    await expect(alert).not.toHaveAttribute('data-input-mode-alert-compact', '');
    await expect(alert.locator('[data-input-mode-alert-action]')).toHaveText('Type Urdu directly');
  }

  // Nothing appears, hides or moves under the writer while they type.
  const before = await editorTop(editor);
  await page.keyboard.type('mera ');
  await expect(editor).toHaveValue(/اردو/);
  await expect(alert).toHaveAttribute('data-input-mode-alert-state', 'privacy');
  expect(Math.abs((await editorTop(editor)) - before), 'the first word does not move the editor').toBeLessThanOrEqual(1);

  // Shown once per browser: a later visit starts quietly even without "Got it".
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.writeUrduTransliterationReady), null, { timeout: 15000 });
  await page.locator('#transliterateTextarea').click();
  await expect(alertFor(page)).toBeHidden();
  await page.keyboard.type('khayal ');
  await expect(page.locator('#transliterateTextarea')).toHaveValue(/اردو/);
  await expect(alertFor(page)).toBeHidden();
});

test('"Got it" hides the Google notice for the rest of the visit', async ({ page }) => {
  await openWriter(page, { available: true }, { noticeSeen: false });
  const alert = alertFor(page);
  await expect(alert).toHaveAttribute('data-input-mode-alert-state', 'privacy');
  await alert.locator('[data-input-mode-alert-dismiss]').click();
  await expect(alert).toBeHidden();
  await page.locator('#transliterateTextarea').click();
  await page.keyboard.type('mera ');
  await expect(page.locator('#transliterateTextarea')).toHaveValue(/اردو/);
  await expect(alert).toBeHidden();
});

test('entering the Rich Editor shows the Google notice before any word is sent', async ({ page }) => {
  const provider = { requests: 0 };
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:8765)/, route => route.abort());
  await page.route(/www\.google\.com\/inputtools\/request/, route => { provider.requests += 1; return route.abort(); });
  await page.goto('/urdu-editor', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => Boolean(window.writeUrduTransliterationReady && window.tinymce && window.tinymce.activeEditor && window.tinymce.activeEditor.initialized), null, { timeout: 20000 });
  const alert = alertFor(page);
  await expect(alert).not.toHaveAttribute('data-input-mode-alert-state', 'privacy');
  // In tests TinyMCE's loading spinner (external fonts are blocked) can hold
  // focus and intercept clicks, so deliver the focus event the page receives
  // when a writer enters the editor iframe.
  await page.evaluate(() => document.getElementById('basic-example_ifr').dispatchEvent(new FocusEvent('focusin', { bubbles: true })));
  await expect(alert).toHaveAttribute('data-input-mode-alert-state', 'privacy');
  expect(provider.requests, 'no word was sent before the notice').toBe(0);
});

test('the Google notice does not appear in direct typing mode', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('write-urdu:input-mode:v1:basic', 'direct'); } catch (error) { /* storage unavailable */ } });
  await openWriter(page, { available: true }, { noticeSeen: false });
  await expect(page.locator('[data-input-mode-control]').first()).toHaveAttribute('data-input-mode', 'direct');
  await expect(alertFor(page)).not.toHaveAttribute('data-input-mode-alert-state', 'privacy');
});

test('choosing direct typing from the Google notice switches mode and retires the notice', async ({ page }) => {
  // Phones show the compact notice; the input-mode switch sits right above it.
  test.skip((page.viewportSize() || { width: 1280 }).width < 600, 'the compact phone notice has only "Got it"');
  const provider = { available: true };
  const editor = await openWriter(page, provider, { noticeSeen: false });
  const alert = alertFor(page);
  // Chosen before typing, so not a single word goes to Google.
  await expect(alert).toHaveAttribute('data-input-mode-alert-state', 'privacy');
  await alert.locator('[data-input-mode-alert-action]').click();
  await expect(page.locator('[data-input-mode-control]').first()).toHaveAttribute('data-input-mode', 'direct');
  await expect(alert).toHaveAttribute('data-input-mode-alert-state', 'direct');
  expect(await page.evaluate(() => localStorage.getItem('write-urdu:google-typing-notice:v1'))).toBe('seen');
  await editor.click();
  await page.keyboard.type('mera ');
  await expect(editor).toHaveValue('mera ');
  expect(provider.requests || 0, 'direct typing sends nothing to Google').toBe(0);
});
