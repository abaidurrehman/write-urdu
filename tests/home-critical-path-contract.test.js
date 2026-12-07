'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Mobile first-value investigation (2026-12-07): on a mid-range phone over 4G
// the home page's first paint waited on synchronous popper, Bootstrap JS (only
// used for tooltips the page does not have) and bootstrap-colorpicker (used by
// the background-colour control hidden in "More"). google_jsapi.js and jQuery
// stay exactly as they are.
const root = path.resolve(__dirname, '..');
for (const file of ['index.html', 'urdu/index.html']) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  assert.doesNotMatch(html, /<script[^>]+popper\.js@/, `${file}: popper is not loaded on the home page`);
  assert.doesNotMatch(html, /<script[^>]+bootstrap@4\.6\.2\/dist\/js\/bootstrap/, `${file}: Bootstrap JS is not loaded on the home page`);
  assert.doesNotMatch(html, /<script[^>]+bootstrap-colorpicker[^>]*><\/script>/, `${file}: the colour picker script is not loaded eagerly`);
  assert.doesNotMatch(html, /<link[^>]+bootstrap-colorpicker[^>]*>/, `${file}: the colour picker stylesheet is not render-blocking`);
  assert.match(html, /function loadColourPicker\(\)/, `${file}: the colour picker loads on demand`);
  assert.match(html, /closest\('\[data-wu-basic-more-toggle\], #demo-input'\)/, `${file}: opening More or the colour control starts loading the picker`);
  assert.match(html, /if \(\$\.fn && \$\.fn\.tooltip\) \$\('\[data-toggle="tooltip"\]'\)\.tooltip\(\);/, `${file}: the tooltip call cannot throw and skip the editor focus`);
  assert.match(html, /<script src="https:\/\/ajax\.googleapis\.com\/ajax\/libs\/jquery\/3\.7\.1\/jquery\.min\.js"><\/script>/, `${file}: jQuery stays as it was`);
  const at = (name) => Math.max(html.indexOf('<script src="' + name + '"></script>'), html.indexOf('<script src="/' + name + '"></script>'));
  const jsapi = at('google_jsapi.js');
  const mainJs = at('main.js');
  assert.ok(jsapi > -1 && jsapi < mainJs, `${file}: google_jsapi.js is untouched and still before main.js`);
}
console.log('home critical path contract passed');
