'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// google_jsapi.js ships its Arabic-script punctuation table as double mojibake
// and must not be edited. input-mode.js repairs the three sequences instead.
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'js', 'input-mode.js'), 'utf8');

const documentStub = {
  readyState: 'complete',
  head: { appendChild() {} },
  addEventListener() {},
  querySelector() { return null; },
  querySelectorAll() { return []; },
  createElement() { return { setAttribute() {}, appendChild() {}, addEventListener() {}, classList: { toggle() {} }, dataset: {} }; }
};
const windowStub = {
  document: documentStub,
  location: { pathname: '/other' },
  localStorage: { getItem() { return null; }, setItem() {} },
  setInterval() { return 1; },
  clearInterval() {},
  addEventListener() {},
  XMLHttpRequest: function XMLHttpRequest() {},
  fetch() {}
};
windowStub.window = windowStub;
vm.runInNewContext(source, Object.assign(windowStub, { document: documentStub, CustomEvent: function () {}, Event: function () {} }), { filename: 'input-mode.js' });

const api = windowStub.WriteUrduPunctuationRepair;
assert.ok(api && typeof api.repair === 'function', 'input-mode.js must expose WriteUrduPunctuationRepair.repair');

const COMMA = 'Ã˜Å’';
const SEMI = 'Ã˜â€º';
const QUESTION = 'Ã˜Å¸';

assert.equal(api.repair('ہے' + COMMA + ' ہے'), 'ہے، ہے', 'comma sequence becomes the Urdu comma U+060C');
assert.equal(api.repair('ہے' + SEMI), 'ہے؛', 'semicolon sequence becomes the Urdu semicolon U+061B');
assert.equal(api.repair('ہے' + QUESTION + QUESTION), 'ہے؟؟', 'every question sequence becomes the Urdu question mark U+061F');
assert.equal(api.repair('plain ASCII, ok? ہے ؟'), 'plain ASCII, ok? ہے ؟', 'clean text is returned unchanged');
assert.equal(api.repair(''), '', 'empty string is safe');
assert.equal(api.repair(null), '', 'null is safe');
assert.equal(api.repair('Ã alone ˜ alone'), 'Ã alone ˜ alone', 'partial sequences are not touched');

// The vendored library itself must stay untouched by this fix.
const vendored = fs.readFileSync(path.join(root, 'google_jsapi.js'), 'utf8');
assert.ok(vendored.includes(QUESTION), 'google_jsapi.js must remain unmodified (protected vendored file)');

console.log('urdu punctuation repair contract passed');
