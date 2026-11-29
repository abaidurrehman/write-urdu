// Shared-card page bidi (WU-UXR-002, CARD-UX-003 on the HTML page): Latin phrases and numbers inside
// Urdu keep their typed order ("Happy Friday!" keeps its "!" at the end), as Slice A did on the canvas.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');

(async () => {
  const { bidiHtml } = await import(pathToFileURL(path.join(root, 'functions', '_lib', 'share-bidi.js')).href);

  assert.equal(bidiHtml('آپ سب کو جمعہ مبارک۔ Happy Friday!'), 'آپ سب کو جمعہ مبارک۔ <bdi dir="ltr">Happy Friday!</bdi>', 'a Latin phrase keeps its trailing punctuation');
  assert.equal(bidiHtml('رابطہ: 0300-1234567'), 'رابطہ: <bdi dir="ltr">0300-1234567</bdi>', 'a phone number keeps its order');
  assert.equal(bidiHtml('عید مبارک'), 'عید مبارک', 'pure Urdu is unchanged');
  assert.equal(bidiHtml('Happy Friday!'), 'Happy Friday!', 'pure Latin is unchanged');
  assert.equal(bidiHtml('سلام <script>alert(1)</script>'), 'سلام &lt;<bdi dir="ltr">script</bdi>&gt;<bdi dir="ltr">alert</bdi>(<bdi dir="ltr">1</bdi>)&lt;/<bdi dir="ltr">script</bdi>&gt;', 'everything is escaped');
  assert.equal(bidiHtml('سلام & شکریہ'), 'سلام &amp; شکریہ', 'ampersands are escaped');
  const text = 'آپ سب کو Happy Friday! رابطہ 0300-1234567';
  assert.equal(bidiHtml(text).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&'), text, 'the visible text (and Copy Urdu) is unchanged');

  const page = fs.readFileSync(path.join(root, 'functions', 's', '[id].js'), 'utf8');
  assert.match(page, /import \{ bidiHtml \} from '\.\.\/_lib\/share-bidi\.js'/, 'the share page uses the helper');
  assert.match(page, /const publicText = bidiHtml\(share\.public_text\)/, 'the shared words are isolated');

  console.log('share bidi contract passed');
})().catch(error => { console.error(error); process.exit(1); });
