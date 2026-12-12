const { test, expect } = require('@playwright/test');

// The early arrival signal is sent before the deferred telemetry script and
// carries only route, tool, locale, device class and the shared session id.
const PAGES = [
  { path: '/', tool: 'basic_editor', route: '/', locale: 'en' },
  { path: '/urdu-editor', tool: 'rich_editor', route: '/urdu-editor', locale: 'en' },
  { path: '/urdu-keyboard', tool: 'urdu_keyboard', route: '/urdu-keyboard', locale: 'en' },
  { path: '/urdu/', tool: 'basic_editor', route: '/', locale: 'ur' }
];

for (const item of PAGES) {
  test(`${item.path} reports writer_arrived before the main telemetry loads`, async ({ page }, testInfo) => {
    const sent = [];
    await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
    await page.route('**/api/events', async route => {
      try { (JSON.parse(route.request().postData() || '{}').events || []).forEach(event => sent.push(event)); } catch (error) { /* ignore */ }
      await route.fulfill({ status: 202, body: '{}' });
    });
    let telemetryScriptAt = null;
    page.on('request', request => { if (/product-telemetry\.js/.test(request.url()) && telemetryScriptAt === null) telemetryScriptAt = Date.now(); });
    const arrivedAt = [];
    page.on('request', request => { if (/\/api\/events$/.test(request.url()) && /writer_arrived/.test(request.postData() || '')) arrivedAt.push(Date.now()); });
    await page.goto(item.path, { waitUntil: 'domcontentloaded' });
    await expect.poll(() => sent.filter(event => event.event_name === 'writer_arrived').length, { timeout: 5000 }).toBe(1);
    const arrived = sent.find(event => event.event_name === 'writer_arrived');
    expect(arrived.tool).toBe(item.tool);
    expect(arrived.route).toBe(item.route);
    expect(arrived.locale).toBe(item.locale);
    expect(arrived.device_class).toBe(testInfo.project.name.includes('mobile') ? 'mobile' : 'desktop');
    expect(arrived.session_id).toMatch(/^[a-zA-Z0-9-]+$/);
    expect(Object.keys(arrived).sort()).toEqual(['device_class', 'event_id', 'event_name', 'locale', 'route', 'session_id', 'tool']);
    if (telemetryScriptAt !== null) expect(arrivedAt[0]).toBeLessThanOrEqual(telemetryScriptAt);
    const session = await page.evaluate(() => sessionStorage.getItem('write-urdu:telemetry-session:v1'));
    expect(session).toBe(arrived.session_id);
  });
}

test('pages that are not writers do not send writer_arrived', async ({ page }) => {
  const sent = [];
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
  await page.route('**/api/events', async route => {
    try { (JSON.parse(route.request().postData() || '{}').events || []).forEach(event => sent.push(event)); } catch (error) { /* ignore */ }
    await route.fulfill({ status: 202, body: '{}' });
  });
  await page.goto('/urdu-card-studio', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  expect(sent.filter(event => event.event_name === 'writer_arrived')).toEqual([]);
});
