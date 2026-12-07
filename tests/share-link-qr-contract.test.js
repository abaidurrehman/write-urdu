'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const module_ = read('js/share-link-qr.js');
assert.match(module_, /show: 'Show QR code'/, 'English toggle label');
assert.match(module_, /show: 'QR کوڈ دکھائیں'/, 'Urdu toggle label');
assert.match(module_, /caption: 'Print or show this code\. Scanning it opens this Urdu writing\.'/, 'explains what the code is for');
assert.match(module_, /var LIBRARY = '\/js\/vendor\/qrcode\.js';/, 'reuses the bundled QR library');
assert.match(module_, /if \(root\.QRCode\) return Promise\.resolve\(root\.QRCode\);/, 'library loads only when asked');
assert.match(module_, /telemetry\.track\('share_clicked', \{ tool: tool, format: 'png', success: true \}\)/, 'download is counted with no link or content');
assert.doesNotMatch(module_.slice(module_.indexOf('function track('), module_.indexOf('function attach(')), /url/, 'telemetry never includes the link');
assert.match(module_, /canvas\.style\.removeProperty\('width'\)/, 'the code never widens the page on phones');

assert.match(read('js/basic-writer-publish.js'), /attachShareQr\(node, result\.url, 'basic_editor'\);/, 'Basic Writer link dialog offers the QR');
assert.match(read('js/card-studio-publish.js'), /attachShareQr\(node, result\.url, 'card_studio'\);/, 'Card Studio link dialog offers the QR');
assert.match(read('js/share-page.js'), /window\.WriteUrduShareLinkQr\.attach\(copy, publicUrl\(\)/, 'public share page offers the QR');
const sharePage = read('functions/s/[id].js');
assert.ok(sharePage.indexOf('<script src="/js/share-link-qr.js"></script>') > -1 && sharePage.indexOf('/js/share-link-qr.js') < sharePage.indexOf('/js/share-page.js'), 'share page loads the QR module (same origin, before share-page.js)');
for (const css of ['css/card-studio-publish.css', 'css/share-page.css']) {
  assert.match(read(css), /\.wu-share-qr-code \{[^}]*width: min\(240px, 100%\)/, `${css}: QR fits small screens`);
}

console.log('share link QR contract passed');
