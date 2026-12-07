'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Product Pulse review 2026-12-06: Typing Practice (#3 entry page), the InPage
// converter, Image to Text, Text Cleaner, Bill generator and Roman Urdu
// converter were all counted as "content", so Tool usage could not show them;
// and Basic -> Rich arrivals were never counted (0 ready / 0 restored).
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const TOOLS = {
  '/urdu-typing-practice': 'typing_practice',
  '/tools/inpage-unicode-converter': 'inpage_converter',
  '/urdu-ocr': 'image_to_text',
  '/urdu-text-cleaner': 'text_cleaner',
  '/urdu-bill-generator': 'bill_generator',
  '/roman-urdu-transliteration': 'roman_converter'
};
const client = read('js/product-telemetry.js');
const server = read('functions/api/events.js');
const pulse = read('js/product-pulse.js');
const serverTools = server.slice(server.indexOf('const TOOLS = new Set(['), server.indexOf(']);', server.indexOf('const TOOLS = new Set([')));
for (const [route, tool] of Object.entries(TOOLS)) {
  assert.ok(client.includes(`'${route}': '${tool}'`), `${route} is attributed to ${tool}, not "content"`);
  assert.ok(serverTools.includes(`'${tool}'`), `/api/events accepts the ${tool} tool`);
  assert.match(pulse, new RegExp(`${tool}: '[^']+'`), `Product Pulse has a readable label for ${tool}`);
}

const entry = read('js/card-studio-entry.js');
assert.match(entry, /function attachRichEnvelope\(incoming\)/, 'Rich Editor attaches a continuation envelope before importing');
assert.match(entry, /!window\.WriteUrduWorkspaceHandoff && attempt < HANDOFF_WAIT_ATTEMPTS/, 'Rich Editor waits briefly for the handoff module before importing');

console.log('measurement gaps contract passed');
