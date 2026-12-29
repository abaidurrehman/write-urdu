const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Google's transliteration control swaps the last typed word silently. Card
// Studio's card follows `input` events, so the converted word must be
// re-announced or the card and its export keep the English letters.
const studio = fs.readFileSync(path.join(__dirname, '..', 'js', 'card-studio.js'), 'utf8');

assert.match(studio, /function syncSilentConversions\(ids\)/, 'Card Studio must re-read fields after Google swaps a word silently');
assert.match(studio, /control\.makeTransliteratable\(\['cardText', 'cardCanvasEditor', 'cardAttribution'\]\);\s*syncSilentConversions\(\['cardText', 'cardCanvasEditor', 'cardAttribution'\]\);/, 'The side text box, the canvas editor and the credit field follow silent conversions');
assert.match(studio, /field\.dispatchEvent\(new Event\('input', \{ bubbles: true \}\)\)/, 'A silent swap is announced as a normal input event');
assert.match(studio, /dataset\.cardSilentSyncBound/, 'Retrying Google typing must not bind the fields twice');

console.log('card studio silent conversion contract passed');
