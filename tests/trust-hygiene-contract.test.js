'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

// TinyMCE 6.2+ shows an "Upgrade" promotion in the menu bar unless disabled.
// Write Urdu's core tools are free, so the promotion must never render.
for (const file of ['urdu-editor.html', 'urdu/urdu-editor.html']) {
  const html = read(file);
  const init = html.slice(html.lastIndexOf('tinymce.init({'));
  assert.match(init, /promotion:\s*false/, `${file}: TinyMCE init must disable the Upgrade promotion`);
}

// Logo paths must be root-absolute so nested routes (/tools/, /urdu/) do not
// request /tools/image/logo10.png and drop the logo from exports.
for (const file of ['js/site-runtime.js', 'js/v2-shell.js']) {
  const source = read(file);
  assert.doesNotMatch(source, /['"]image\/logo10\.png/, `${file}: logo path must start with /image/`);
}

console.log('trust and hygiene contract passed');
