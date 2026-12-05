'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// google_jsapi.js ships its Arabic-script punctuation table as double mojibake
// and writes typed digits as Arabic-Indic digits. It must not be edited.
// input-mode.js repairs the three punctuation sequences and converts the digit
// run before the caret to Latin digits (product decision 2026-12-05).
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
assert.ok(typeof api.normalizeTrailingDigits === 'function', 'input-mode.js must expose normalizeTrailingDigits');

const COMMA = '\u00C3\u02DC\u00C5\u2019';
const SEMI = '\u00C3\u02DC\u00E2\u20AC\u00BA';
const QUESTION = '\u00C3\u02DC\u00C5\u00B8';

assert.equal(api.repair('\u06C1\u06D2' + COMMA + ' \u06C1\u06D2'), '\u06C1\u06D2\u060C \u06C1\u06D2', 'comma sequence becomes the Urdu comma U+060C');
assert.equal(api.repair('\u06C1\u06D2' + SEMI), '\u06C1\u06D2\u061B', 'semicolon sequence becomes the Urdu semicolon U+061B');
assert.equal(api.repair('\u06C1\u06D2' + QUESTION + QUESTION), '\u06C1\u06D2\u061F\u061F', 'every question sequence becomes the Urdu question mark U+061F');
assert.equal(api.repair('plain ASCII, ok? \u06C1\u06D2 \u061F'), 'plain ASCII, ok? \u06C1\u06D2 \u061F', 'clean text is returned unchanged');
assert.equal(api.repair(''), '', 'empty string is safe');
assert.equal(api.repair(null), '', 'null is safe');
assert.equal(api.repair('\u00C3 alone \u02DC alone'), '\u00C3 alone \u02DC alone', 'partial sequences are not touched');

// Latin digits: Google commits "2026 " as Arabic-Indic digits plus a space.
const ARABIC_INDIC_2026 = '\u0662\u0660\u0662\u0666';
assert.equal(api.normalizeTrailingDigits('\u0645\u06CC\u06BA ' + ARABIC_INDIC_2026 + ' '), '\u0645\u06CC\u06BA 2026 ', 'digit run before the caret becomes Latin digits');
assert.equal(api.normalizeTrailingDigits(ARABIC_INDIC_2026), '2026', 'digits at the very end convert');
assert.equal(api.normalizeTrailingDigits(ARABIC_INDIC_2026 + '\u060C '), '2026\u060C ', 'digits followed by Urdu punctuation and a space convert');
assert.equal(api.normalizeTrailingDigits(ARABIC_INDIC_2026 + ' \u0645\u06CC\u06BA'), ARABIC_INDIC_2026 + ' \u0645\u06CC\u06BA', 'digits earlier in the text are left alone');
assert.equal(api.normalizeTrailingDigits('\u06F2\u06F0\u06F2\u06F6 '), '\u06F2\u06F0\u06F2\u06F6 ', 'Urdu (extended Arabic-Indic) digits typed on purpose are never converted');
assert.equal(api.normalizeTrailingDigits(''), '', 'empty string is safe');
assert.equal(api.normalizeTrailingDigits(null), '', 'null is safe');

// Emails, web addresses and @handles stay as typed: conversion pauses when
// the text before the caret starts one of them.
assert.equal(typeof api.startsProtectedToken, 'function', 'startsProtectedToken must be exposed');
assert.equal(api.startsProtectedToken('mera email abc', '@'), true, 'word then @ starts an email');
assert.equal(api.startsProtectedToken('dekho ', '@'), true, '@ at a word start begins a handle');
assert.equal(api.startsProtectedToken('site https', ':'), true, 'https: starts a web address');
assert.equal(api.startsProtectedToken('site http', ':'), true, 'http: starts a web address');
assert.equal(api.startsProtectedToken('aur www', '.'), true, 'www. starts a web address');
assert.equal(api.startsProtectedToken('theek hai', '.'), false, 'a sentence-ending full stop does not pause conversion');
assert.equal(api.startsProtectedToken('waqt', ':'), false, 'a colon after an ordinary word does not pause conversion');
assert.equal(api.startsProtectedToken('hai', ','), false, 'other keys never pause conversion');

// The vendored library itself must stay untouched by this fix.
const vendored = fs.readFileSync(path.join(root, 'google_jsapi.js'), 'utf8');
assert.ok(vendored.includes(QUESTION), 'google_jsapi.js must remain unmodified (protected vendored file)');

console.log('urdu punctuation and digit repair contract passed');
