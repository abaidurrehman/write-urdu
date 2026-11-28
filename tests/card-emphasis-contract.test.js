// WU-UXR-002 Slice L (CARD-UX-026, 027): Greeting and Notice defaults, and an emphasised first line.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const core = require('../js/card-studio-core.js');

function createMockContext() {
  const state = { fontSize: 64 };
  const ctx = {
    textBaseline: 'alphabetic',
    direction: 'ltr',
    measureText(value) { return { width: Array.from(String(value)).length * state.fontSize * 0.38 }; }
  };
  Object.defineProperty(ctx, 'font', {
    get() { return state.fontSize + 'px sans-serif'; },
    set(value) { const match = /^(\d+(?:\.\d+)?)px/.exec(String(value)); if (match) state.fontSize = Number(match[1]); }
  });
  return ctx;
}

const box = { x: 0, y: 0, width: 860, height: 900 };
const project = (value, emphasis) => core.normalizeCardProject({ text: { value, fontSize: 60, lineHeight: 1.6, emphasis } });

// Normalising: the default is none, unknown values fall back, saved "announcement" cards become Notice.
assert.equal(core.normalizeCardProject({}).text.emphasis, 'none');
assert.equal(core.normalizeCardProject({ text: { emphasis: 'first-line' } }).text.emphasis, 'first-line');
assert.equal(core.normalizeCardProject({ text: { emphasis: 'shout' } }).text.emphasis, 'none');
assert.equal(core.normalizeCardProject({ useCase: 'announcement' }).useCase, 'notice', 'saved announcement cards open as Notice');
assert.equal(core.normalizeCardProject({ useCase: 'greeting' }).useCase, 'greeting');
assert.equal(core.normalizeCardProject({ useCase: 'notice' }).useCase, 'notice');

// Layout: the first written line is 1.4 times the base size; the rest keep the base size.
const two = 'اعلانِ عام\nمحلہ کمیٹی کا اجلاس اتوار کو ہوگا۔';
const plain = core.layoutCardText(createMockContext(), project(two, 'none'), box);
const emphasised = core.layoutCardText(createMockContext(), project(two, 'first-line'), box);
assert.equal(plain.lines.length, 2);
assert.equal(emphasised.lines.length, 2);
assert.equal(emphasised.lines[0].fontSize, 84, 'first line is 1.4 × 60');
assert.equal(emphasised.lines[1].fontSize, 60, 'second line keeps the base size');
assert.ok(Math.abs(emphasised.lines[0].lineHeight - 84 * 1.6) < 0.01, 'first line has its own line height');
assert.ok(emphasised.height > plain.height, 'the larger first line makes the text block taller');
assert.ok(Math.abs((emphasised.height - plain.height) - (84 - 60) * 1.6) < 0.01, 'height grows by exactly the extra first-line height');

// A single written line is not made bigger on its own.
const one = core.layoutCardText(createMockContext(), project('عید مبارک', 'first-line'), box);
assert.equal(one.lines[0].fontSize || one.fontSize, 60, 'one line stays at the base size');

// Auto-fit counts the larger first line: the fitted block still fits the box.
const fitted = core.findBestFontSize(createMockContext(), core.normalizeCardProject({ text: { value: two, emphasis: 'first-line', fontMode: 'auto' } }), { x: 0, y: 0, width: 860, height: 400 });
assert.ok(fitted.height <= 400, 'auto-fit keeps the emphasised block inside the box');
assert.ok(fitted.lines[0].fontSize >= Math.round(fitted.lines[1].fontSize * 1.35), 'the fitted first line stays emphasised');

(async () => {
  const { sanitizeRemixPayload } = await import(pathToFileURL(path.join(root, 'functions', '_lib', 'share-remix.js')).href);
  const remix = useCase => JSON.stringify({ version: 1, project: {
    version: 2, useCase, presetId: 'portrait', templateId: 'minimal-white',
    text: { value: two, fontFamily: 'Noto Naskh Arabic', fontMode: 'auto', fontSize: 60, minFontSize: 24, maxFontSize: 120, color: '#111111', align: 'center', verticalAlign: 'center', lineHeight: 1.6, shadow: 'none', emphasis: 'first-line',
      transform: { x: 0.1, y: 0.1, width: 0.8, height: 0.8, horizontalAnchor: 'center', verticalAnchor: 'center' } },
    attribution: { enabled: false, value: '', fontFamily: 'Noto Naskh Arabic', fontSizeRatio: 0.5, color: '#111111' },
    background: { type: 'solid', color: '#ffffff', fit: 'cover', positionX: 0.5, positionY: 0.5, overlayColor: '#000000', overlayOpacity: 0, blur: 0 },
    watermark: { enabled: false, position: 'bottom-left' }
  } });
  const kept = sanitizeRemixPayload(remix('notice'), two, '');
  assert.equal(kept.mode, 'design');
  assert.equal(kept.payload.project.text.emphasis, 'first-line', 'published links keep the emphasised first line');
  assert.equal(kept.payload.project.useCase, 'notice');
  assert.equal(sanitizeRemixPayload(remix('greeting'), two, '').payload.project.useCase, 'greeting');
  console.log('card emphasis contract passed');
})().catch(error => { console.error(error); process.exit(1); });
