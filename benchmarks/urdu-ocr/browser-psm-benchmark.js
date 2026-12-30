// Browser OCR benchmark (2026-12-30): tesseract.js 7.0.0 + urd, PSM 3 vs 6 vs 11, on synthetic fixtures rendered
// in the live site's Naskh fallback (Arial) and Noto Nastaliq Urdu. Run: node benchmarks/urdu-ocr/browser-psm-benchmark.js
// Needs network (write-urdu.com for the Nastaliq font, jsDelivr for Tesseract.js). Prints JSON rows with CER/WER.
const { chromium } = require('playwright');
const AD = /googlesyndication|doubleclick|googletagmanager|google-analytics|fundingchoices|\/api\/events/;

const FIX = [
  { id: 'short', text: 'اردو لکھیں' },
  { id: 'sentence', text: 'میرا نام احمد ہے اور میں پاکستان سے ہوں۔' },
  { id: 'two-lines', text: 'میرا نام احمد ہے اور میں پاکستان سے ہوں۔ آج موسم بہت اچھا ہے۔', width: 700 },
  { id: 'paragraph', text: 'اردو پاکستان کی قومی زبان ہے۔ یہ زبان کروڑوں لوگ بولتے اور لکھتے ہیں۔ اس کا رسم الخط بہت خوبصورت ہے اور اس میں شاعری کی پرانی روایت ہے۔', width: 600 },
  { id: 'numbers', text: 'میری عمر 25 سال ہے اور فون نمبر 0300 ہے۔' },
  { id: 'eastern-numbers', text: 'قیمت ۱۲۵۰ روپے ہے۔' },
  { id: 'mixed-english', text: 'میں WhatsApp پر پیغام بھیجوں گا۔' },
  { id: 'punctuation', text: 'کیا آپ آئیں گے؟ ہاں، ضرور!' },
  { id: 'low-res', text: 'میرا نام احمد ہے اور میں پاکستان سے ہوں۔', size: 16 },
  { id: 'screenshot-dark', text: 'آپ کیسے ہیں؟ میں ٹھیک ہوں۔', bg: '#0b141a', fg: '#e9edef' },
  { id: 'screenshot-bubble', text: 'کل ملاقات ہوگی ان شاء اللہ', bg: '#d9fdd3', fg: '#111b21' },
  { id: 'rotated', text: 'میرا نام احمد ہے اور میں پاکستان سے ہوں۔', rotate: 2 },
  { id: 'blur', text: 'میرا نام احمد ہے اور میں پاکستان سے ہوں۔', blur: 0.8 },
];
FIX.slice().forEach(f=>FIX.push({...f,id:f.id+'+pad',pad:true}));
const FONTS = ['naskh', 'nastaliq'];

function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const norm = s => s.replace(/[\u200c\u200d\u200f\u200e]/g, '').replace(/\s+/g, ' ').replace(/ ([۔؟،!])/g, '$1').trim();
const cer = (ref, hyp) => lev(norm(ref), norm(hyp)) / norm(ref).length;
const wer = (ref, hyp) => { const r = norm(ref).split(' '), h = norm(hyp).split(' '); return lev(r, h) / r.length; };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, serviceWorkers: 'block' });
  await page.route(AD, r => r.abort());
  await page.goto('https://write-urdu.com/', { waitUntil: 'load' });
  await page.waitForTimeout(3000);
  const nastaliq = await page.evaluate(() => getComputedStyle(document.querySelector('#transliterateTextarea')).fontFamily);
  const images = {};
  for (const font of FONTS) for (const f of FIX) {
    const ff = font === 'naskh' ? 'Arial, sans-serif' : nastaliq;
    const size = f.size || (font === 'naskh' ? 36 : 34);
    await page.evaluate(({ f, ff, size }) => {
      let el = document.getElementById('ocr-fixture');
      if (!el) { el = document.createElement('div'); el.id = 'ocr-fixture'; document.body.appendChild(el); }
      el.dir = 'rtl';
      el.textContent = f.text;
      el.style.cssText = `position:fixed;top:0;left:0;z-index:2147483647;padding:${f.pad?"30px 28px 200px":"24px 28px"};width:${f.width || 900}px;font-family:${ff};font-size:${size}px;line-height:2;background:${f.bg || '#fff'};color:${f.fg || '#111'};transform:rotate(${f.rotate || 0}deg);filter:blur(${f.blur || 0}px);box-sizing:content-box`;
    }, { f, ff, size });
    await page.waitForTimeout(150);
    const buf = await page.locator('#ocr-fixture').screenshot();
    images[font + ':' + f.id] = 'data:image/png;base64,' + buf.toString('base64');
  }
  await page.goto('https://write-urdu.com/urdu-ocr', { waitUntil: 'load' });
  await page.addScriptTag({ url: 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js' });
  const out = await page.evaluate(async (images) => {
    const w = await Tesseract.createWorker('urd', 1);
    const res = {};
    for (const psm of ['3', '6', '11']) {
      await w.setParameters({ tessedit_pageseg_mode: psm, preserve_interword_spaces: '1' });
      for (const [k, v] of Object.entries(images)) { const t0 = performance.now(); const r = await w.recognize(v); res[psm + '|' + k] = { text: r.data.text.trim(), conf: r.data.confidence, ms: Math.round(performance.now() - t0) }; }
    }
    return res;
  }, images);
  const rows = [];
  const byId = Object.fromEntries(FIX.map(f => [f.id, f]));
  for (const [key, r] of Object.entries(out)) {
    const [psm, fk] = key.split('|'); const [font, id] = fk.split(':');
    rows.push({ psm, font, id, cer: +cer(byId[id].text, r.text).toFixed(3), wer: +wer(byId[id].text, r.text).toFixed(3), ms: r.ms, conf: r.conf, text: r.text.replace(/\n/g, ' / ').slice(0, 70) });
  }
  console.log(JSON.stringify({ nastaliq, rows }));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
