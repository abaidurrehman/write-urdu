// WU-UXR-002 Slice P2 (CARD-UX-036): the shared-card page draws its Urdu words in a self-hosted
// Noto Nastaliq Urdu, allowed by its own CSP, with the font's licence shipped beside it.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), 'utf8');

const fontPath = path.join(root, 'fonts', 'noto-nastaliq-urdu-arabic.woff2');
assert.ok(fs.existsSync(fontPath), 'the Arabic-script Noto Nastaliq Urdu WOFF2 is self-hosted under /fonts/');
const bytes = fs.readFileSync(fontPath);
assert.equal(bytes.subarray(0, 4).toString('latin1'), 'wOF2', 'the font is a WOFF2 file');
assert.ok(bytes.length <= 300 * 1024, 'the font stays a small Arabic-script subset (≤ 300 KB)');
assert.match(read('fonts', 'OFL.txt'), /SIL Open Font License, Version 1\.1/, 'the OFL licence ships with the font');

const css = read('css', 'share-page.css');
assert.match(css, /@font-face\{font-family:"Noto Nastaliq Urdu";[^}]*src:url\("\/fonts\/noto-nastaliq-urdu-arabic\.woff2"\) format\("woff2"\)/, 'share-page.css declares the self-hosted face');
assert.match(css, /@font-face\{[^}]*font-display:swap/, 'text shows at once and swaps when the font arrives');
assert.match(css, /@font-face\{[^}]*unicode-range:U\+0600-06FF/, 'the face only covers Arabic-script text');

const page = read('functions', 's', '[id].js');
assert.match(page, /font-src 'self'/, "the share page CSP allows same-origin fonts explicitly");
assert.doesNotMatch(page, /fonts\.googleapis|fonts\.gstatic/, 'no third-party font request on the recipient page');

const headers = read('_headers');
assert.match(headers, /\/fonts\/\*\s*\n\s+Cache-Control: public, max-age=31536000, immutable/, 'fonts are cached long-term');

console.log('share page font contract passed');
