'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// A writer "view" is only counted once the deferred telemetry script runs
// (10-23 s on a mid-range phone), so visitors who leave while the page loads
// were invisible. writer_arrived is a content-free signal sent from a tiny
// inline script at the top of the writer pages; writer_viewed is unchanged.
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const events = read('functions/api/events.js');
const eventNames = events.slice(events.indexOf('const EVENT_NAMES'), events.indexOf(']);', events.indexOf('const EVENT_NAMES')));
assert.ok(eventNames.includes("'writer_arrived'"), '/api/events accepts writer_arrived');
const metricColumns = events.slice(events.indexOf('const METRIC_COLUMNS'), events.indexOf('];', events.indexOf('const METRIC_COLUMNS')));
assert.ok(metricColumns.indexOf("'writer_arrived'") > -1 && metricColumns.indexOf("'writer_arrived'") < metricColumns.indexOf("'writer_viewed'"), 'writer_arrived is a rollup column, ordered before writer_viewed');
assert.ok(events.indexOf('0 AS writer_arrived,') > -1 && events.indexOf('0 AS writer_arrived,') < events.indexOf('0 AS writer_viewed,'), 'legacy backfill select keeps the column order');
assert.ok(events.includes("if (event.eventName === 'writer_arrived') delta.writer_arrived += 1;"), 'writer_arrived increments its own counter');

const migration = read('migrations/0023_writer_arrived.sql');
for (const table of ['product_hourly_metrics', 'product_hourly_locale_metrics', 'product_hourly_device_metrics']) {
  assert.ok(migration.includes(`ALTER TABLE ${table} ADD COLUMN writer_arrived INTEGER NOT NULL DEFAULT 0;`), `migration adds writer_arrived to ${table}`);
}

for (const file of ['index.html', 'urdu-editor.html', 'urdu-keyboard.html', 'urdu/index.html', 'urdu/urdu-editor.html', 'urdu/urdu-keyboard.html']) {
  const html = read(file);
  const start = html.indexOf('<script data-wu-writer-arrived>');
  assert.ok(start > -1, `${file}: early arrival signal present`);
  const end = html.indexOf('</script>', start);
  const snippet = html.slice(start, end);
  assert.ok(start < html.search(/<link[^>]+rel="?stylesheet/i), `${file}: signal runs before any stylesheet`);
  assert.ok(start < html.indexOf('<script src'), `${file}: signal runs before any external script`);
  assert.match(snippet, /event_name: 'writer_arrived'/, `${file}: sends writer_arrived`);
  assert.match(snippet, /'write-urdu:telemetry-session:v1'/, `${file}: shares the telemetry session key`);
  assert.doesNotMatch(snippet, /\.value|textContent|innerText|innerHTML|referrer|userAgent/, `${file}: content-free (no text, referrer or user agent)`);
  assert.ok(snippet.length < 2000, `${file}: stays tiny`);
}

const pulseApi = read('functions/api/internal/product-pulse.js');
assert.match(pulseApi, /SUM\(writer_arrived\) AS writer_arrived/, 'Product Pulse reads writer_arrived');
assert.match(pulseApi, /viewed_rate: boundedRate\(totals\.writer_viewed, totals\.writer_arrived\)/, 'Product Pulse reports viewed ÷ arrived by device');
const pulseUi = read('js/product-pulse.js');
assert.match(pulseUi, /writer_arrived/, 'Product Pulse page shows arrivals');

console.log('writer arrived contract passed');
