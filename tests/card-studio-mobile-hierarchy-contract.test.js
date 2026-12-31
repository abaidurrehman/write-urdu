'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const ui = read('js/card-studio-ui.js');
const css = read('css/card-studio.css');

assert.match(ui, /function setupPhoneHierarchy\(\)/, 'Card Studio phone hierarchy lives in one place');
assert.match(ui, /matchMedia\('\(max-width: 767px\)'\)/, 'phones only (D-UX2-1, 2026-12-25); tablets and computers keep their layout');
assert.match(ui, /cardSocialMode/, 'the Instagram and WhatsApp makers keep their own layout');
assert.match(ui, /data-card-finish-row/, 'finish row with Download and Publish & Share');
assert.match(ui, /data-card-more-toggle/, 'More holds the remaining actions');
assert.match(ui, /aria-expanded/, 'More announces whether it is open');
assert.match(ui, /data-card-phone-typing/, 'typing mode clears the bottom bars for the on-screen keyboard');
assert.doesNotMatch(ui, /cloneNode\(/, 'existing buttons move; they are not copied, so their handlers and hooks stay');
assert.match(ui, /more: 'More'/, 'More label in English');
assert.match(ui, /more: 'مزید'/, 'More label in Urdu');

assert.match(css, /WU-UXR-002 Slice O/, 'phone hierarchy styles are labelled');
assert.match(css, /@media\(max-width:767px\)[^]*\.card-studio-preview\{[^}]*position:sticky/, 'sticky preview on phones');
assert.match(css, /scroll-margin-top:calc\(/, 'step panels land below the sticky preview');

// Follow-up (prepared 2026-12-30): phone shortcuts to the Format step's starting points, above the Content text box.
const page = read('urdu-card-studio.html');
assert.match(page, /data-card-use-case-shortcuts[^>]*hidden/, 'the starting-point shortcuts are hidden unless the phone layout shows them');
['quote', 'social', 'story', 'greeting', 'notice'].forEach((id) => assert.match(page, new RegExp('data-card-use-case-shortcut="' + id + '"'), id + ' shortcut'));
assert.match(ui, /function seatUseCaseShortcuts\(\)/, 'the shortcut row is kept right above the text box after the input controls move in');
assert.match(ui, /\[data-card-use-case="' \+ button\.dataset\.cardUseCaseShortcut/, 'a shortcut presses the real Format tile, so template_used is counted once');
assert.match(css, /\[data-card-phone-layout\] \.card-studio-use-case-shortcuts\{display:block!important/, 'shortcuts show on phones only');

const spec = read('specs/WU-UXR-002-card-studio-ux-remediation.md');
assert.match(spec, /D-UX2-1[^\n]*2026-12-25[^\n]*phones only/, 'phone-only Card Studio approval is recorded in the spec');
console.log('Card Studio mobile hierarchy contract passed');
