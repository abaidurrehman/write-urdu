'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const source = read('js/social-direct-workspace.js');

assert.match(source, /function placeWorkspaceFirstOnPhones\(workspace\)/, 'WhatsApp maker reorders for phones in one place');
assert.match(source, /matchMedia\('\(max-width: 767px\)'\)/, 'phone breakpoint only; desktop keeps its order');
assert.match(source, /if \(mode === 'whatsapp'\) placeWorkspaceFirstOnPhones\(root\);/, 'only the WhatsApp Status maker is reordered (D-UX2-1 narrow approval)');
assert.doesNotMatch(source, /style\.order|order:\s*-?\d/, 'DOM order changes, not CSS order, so keyboard and screen-reader order match what is seen');

const spec = read('specs/WU-UXR-002-card-studio-ux-remediation.md');
assert.match(spec, /D-UX2-1[^\n]*WhatsApp Status maker only/, 'D-UX2-1 narrow approval is recorded in the spec');
console.log('WhatsApp Status mobile order contract passed');
