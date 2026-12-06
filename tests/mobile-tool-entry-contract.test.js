'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const pages = {
  'qr-code-generator.html': '#qrType',
  'tools/urdu-voice-typing.html': '#voice-control-title',
  'urdu-typing-practice.html': '#practice-workspace-title',
  'urdu-text-cleaner.html': '#cleanerSource',
  'urdu-name-art-maker.html': '#nameArtText'
};
for (const [file, href] of Object.entries(pages)) {
  const html = read(file);
  const count = (html.match(/class="wu-mobile-jump"/g) || []).length;
  assert.equal(count, 1, `${file}: exactly one mobile shortcut`);
  assert.match(html, new RegExp(`class="wu-mobile-jump" href="${href}"`), `${file}: shortcut targets ${href}`);
  assert.ok(html.includes(`id="${href.slice(1)}"`), `${file}: shortcut target ${href} exists`);
}
assert.match(read('urdu/tools/urdu-voice-typing.html'), /class="wu-mobile-jump"[^>]*>ابھی اردو بولیں/, 'Urdu voice page localizes the shortcut');

const css = read('css/site-header.css');
assert.match(css, /\.wu-mobile-jump \{ display: none; \}/, 'shortcut is hidden by default (desktop unchanged)');
assert.match(css, /@media \(max-width: 767px\) \{\s*\.wu-mobile-jump \{[^}]*display: inline-flex;[^}]*min-height: 48px;/, 'shortcut shows only on phones with a 48px touch target');

console.log('mobile tool entry contract passed');
