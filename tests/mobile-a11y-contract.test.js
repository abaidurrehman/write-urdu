'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

// Mobile Basic Writer: Create Card and Share were forced to a zero flex basis
// with min-width 0, so their labels overflowed and were clipped after text.
const navCss = read('css/outcome-navigation.css');
assert.doesNotMatch(navCss, /wu-basic-command--copy\{flex:1 1 0;min-width:0/, 'Share/Copy commands must not shrink below their label');
assert.match(navCss, /wu-basic-command--copy\{flex:1 1 auto;min-width:min-content/, 'Share/Copy commands keep at least their content width on mobile');

// Skip link: first focusable element, off-screen until focused, localized.
const header = read('js/site-header-core.js');
assert.match(header, /function renderSkipLink\(header\)/, 'site header must render a skip link');
assert.match(header, /renderSkipLink\(header\);/, 'skip link must be mounted with the header');
assert.match(header, /skipToContent: 'Skip to main content'/, 'English skip link label');
assert.match(header, /skipToContent: '[^']+'/, 'Urdu skip link label');
const headerCss = read('css/site-header.css');
assert.match(headerCss, /\.wu-skip-link \{[^}]*position: absolute;[^}]*top: -80px;/, 'skip link is off-screen and out of layout until focused');
assert.match(headerCss, /\.wu-skip-link:focus,[^{]*\{[^}]*top: 8px;/, 'skip link becomes visible on focus');

// Rich Editor exposes a main landmark.
for (const file of ['urdu-editor.html', 'urdu/urdu-editor.html']) {
  assert.match(read(file), /<div class="col-12 col-md-9" role="main">/, `${file}: main landmark`);
}

console.log('mobile and accessibility contract passed');
