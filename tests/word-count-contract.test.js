const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// Daily word counts (2026-12-29): each page visit reports how many Urdu words
// were typed, spoken or pasted. Numbers only, in their own table, so the
// established hourly rollups never change shape.

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const endpointUrl = pathToFileURL(path.join(root, 'functions', 'api', 'events.js')).href;

function fakeDb() {
  const statements = [];
  return {
    statements,
    prepare(sql) {
      return { sql, args: [], bind(...args) { this.args = args; return this; }, first: async () => null, all: async () => ({ results: [] }), run: async () => ({}) };
    },
    batch: async (list) => { statements.push(...list); return []; }
  };
}

let counter = 0;
function wordsEvent(extra) {
  counter += 1;
  return Object.assign({
    event_id: 'evt-word-count-' + counter,
    session_id: 'session-word-count',
    route: '/',
    locale: 'en',
    tool: 'basic_editor',
    event_name: 'words_added',
    device_class: 'mobile'
  }, extra || {});
}

async function post(onRequestPost, events, db) {
  const request = new Request('https://write-urdu.com/api/events', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://write-urdu.com' },
    body: JSON.stringify({ events })
  });
  const response = await onRequestPost({ request, env: { METRICS_DB: db } });
  return { status: response.status, body: await response.json() };
}

const wordRows = (db) => db.statements.filter((statement) => /INSERT INTO word_hourly_counts/.test(statement.sql));
const otherRollups = (db) => db.statements.filter((statement) => /INSERT INTO product_hourly_(metrics|locale_metrics|device_metrics) \([^)]*\) VALUES/.test(statement.sql));

(async () => {
  const { onRequestPost } = await import(endpointUrl);

  {
    const db = fakeDb();
    const result = await post(onRequestPost, [
      wordsEvent({ words_typed: 12, words_voice: 3, words_pasted: 40 }),
      wordsEvent({ words_typed: 8 }),
      wordsEvent({ tool: 'text_to_speech', route: '/tools/urdu-text-to-speech', words_typed: 5, device_class: 'desktop' })
    ], db);
    assert.equal(result.status, 202);
    assert.equal(result.body.accepted, 3);
    const rows = wordRows(db);
    assert.equal(rows.length, 2, 'One row per tool, locale and device class');
    const basic = rows.find((row) => row.args[1] === 'basic_editor');
    // (bucket_hour, tool, locale, device_class, words_typed, words_voice, words_pasted, reports, latest_event_at)
    assert.deepEqual(basic.args.slice(1, 8), ['basic_editor', 'en', 'mobile', 20, 3, 40, 2], 'Counts add up per row');
    assert.equal(otherRollups(db).length, 0, 'Word counts must not touch the established hourly rollups');
  }

  {
    const db = fakeDb();
    const result = await post(onRequestPost, [wordsEvent({ words_typed: 999999, words_voice: -4, words_pasted: 'lots' })], db);
    assert.equal(result.status, 202);
    assert.deepEqual(wordRows(db)[0].args.slice(4, 7), [5000, 0, 0], 'Counts are capped at 5,000 and junk becomes 0');
  }

  {
    const db = fakeDb();
    const result = await post(onRequestPost, [wordsEvent({ words_typed: 0 }), wordsEvent({ text: 'میرا نام', words_typed: 2 })], db);
    assert.equal(result.body.accepted, 1, 'A report with no words is dropped');
    const sql = wordRows(db).map((row) => row.sql + JSON.stringify(row.args)).join('\n');
    assert.doesNotMatch(sql, /میرا|نام/, 'Text sent by mistake is never stored');
  }

  const events = read('functions/api/events.js');
  assert.match(events, /CREATE TABLE IF NOT EXISTS word_hourly_counts/, 'The endpoint creates its own table, so deploy order does not matter');
  assert.match(read('migrations/0024_word_counts.sql'), /CREATE TABLE IF NOT EXISTS word_hourly_counts/);

  // The browser counter sends numbers only, loads on every page from the shared header
  // and stays off Product OS.
  const client = read('js/word-count.js');
  assert.match(client, /event_name: 'words_added'/);
  assert.doesNotMatch(client, /textOf\(field\)[^;]*body|JSON\.stringify\([^)]*textOf/, 'The writing itself is never put in the request');
  assert.match(client, /\^os\\\./, 'Product OS pages are not counted');
  assert.match(read('site-header.js'), /\/js\/word-count\.js/, 'The shared header loads the counter on every page');
  assert.match(read('js/voice-input-core.js'), /write-urdu:voice-text/, 'Spoken text is announced so it counts as voice');

  // Product OS shows the totals per day and per tool, and copes before the table exists.
  const pulse = read('functions/api/internal/product-pulse.js');
  assert.match(pulse, /tableExists\(db, 'word_hourly_counts'\)/);
  assert.match(pulse, /words\n  \}\);|words\r?\n  \}\);/);
  assert.match(read('os/product-pulse.html'), /id="wordCountPanel"[\s\S]*id="wordDailyChart"[\s\S]*id="wordToolRows"/);
  assert.match(read('js/product-pulse.js'), /renderWords\(data\)/);
  assert.match(read('js/product-pulse.js'), /perDay < 1 \? '<1'/, 'A few words over a long period show <1 a day, not 0');
  assert.match(read('css/product-pulse.css'), /\.os-word-daily \.os-day \{[^}]*max-width: 64px/, 'One day of data does not stretch into one wide bar');
  assert.match(read('write-urdu-privacy.html'), /Urdu words were typed, spoken or pasted \(a number only\)/);

  console.log('word count contract passed');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
