// WU-UXR-002 Slice J (CARD-UX-016): a card made on a designer background can be reopened from its
// public link. The remix payload may name a library background by registry id; a person's own
// photo still never enters the payload.
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const Registry = require(path.join(root, 'js', 'card-background-registry.js'));

const baseProject = background => ({
  version: 2,
  useCase: 'quote',
  presetId: 'portrait',
  templateId: 'classic-nastaliq',
  text: {
    value: 'عید مبارک', fontFamily: 'Noto Nastaliq Urdu', fontMode: 'auto', fontSize: 64, minFontSize: 24, maxFontSize: 120,
    color: '#fff3d2', align: 'center', verticalAlign: 'center', lineHeight: 1.8, shadow: 'none',
    transform: { x: 0.14, y: 0.3, width: 0.72, height: 0.4, horizontalAnchor: 'center', verticalAnchor: 'center', positionCustomized: true }
  },
  attribution: { enabled: false, value: '', fontFamily: 'Noto Nastaliq Urdu', fontSizeRatio: 0.5, color: '#fff3d2' },
  background,
  watermark: { enabled: false, position: 'bottom-left' }
});
const libraryBackground = id => ({ type: 'library', id, color: '#fbf7ef', fit: 'cover', positionX: 0.5, positionY: 0.4, overlayColor: '#000000', overlayOpacity: 0.2, blur: 0 });
const payload = project => JSON.stringify({ version: 1, project });

(async () => {
  const ids = await import(pathToFileURL(path.join(root, 'functions', '_lib', 'card-background-ids.js')).href);
  const registryIds = Registry.getAllBackgrounds().map(background => background.id).sort();
  assert.deepStrictEqual([...ids.CARD_BACKGROUND_IDS].sort(), registryIds, 'functions/_lib/card-background-ids.js must list exactly the registry backgrounds (run npm run card-backgrounds:ids)');

  const { sanitizeRemixPayload, readStoredRemix } = await import(pathToFileURL(path.join(root, 'functions', '_lib', 'share-remix.js')).href);
  const known = registryIds[0];

  const accepted = sanitizeRemixPayload(payload(baseProject(libraryBackground(known))), 'عید مبارک', '');
  assert.strictEqual(accepted.mode, 'design', 'a known library background keeps the design');
  assert.strictEqual(accepted.payload.project.background.type, 'library');
  assert.strictEqual(accepted.payload.project.background.id, known);
  assert.strictEqual(accepted.payload.project.background.positionY, 0.4, 'position survives');
  assert.strictEqual(accepted.payload.project.background.overlayOpacity, 0.2, 'overlay survives');
  assert.ok(!('src' in accepted.payload.project.background) && !('imageAssetId' in accepted.payload.project.background), 'no image reference is stored');

  const stored = readStoredRemix('design', JSON.stringify(accepted.payload), 'عید مبارک', '');
  assert.strictEqual(stored && stored.project.background.id, known, 'a stored library design reads back');

  assert.strictEqual(sanitizeRemixPayload(payload(baseProject(libraryBackground('not-a-real-background'))), 'عید مبارک', '').mode, 'text_only', 'unknown ids are rejected');
  assert.strictEqual(sanitizeRemixPayload(payload(baseProject(libraryBackground('../secret'))), 'عید مبارک', '').mode, 'text_only', 'path-like ids are rejected');
  assert.strictEqual(sanitizeRemixPayload(payload(baseProject({ ...libraryBackground(known), type: 'image', imageAssetId: 'x_image' })), 'عید مبارک', '').mode, 'text_only', 'uploaded photos are still rejected');
  assert.strictEqual(sanitizeRemixPayload(payload(baseProject({ type: 'gradient', gradientId: 'midnight-blue', color: '#000000', fit: 'cover', positionX: 0.5, positionY: 0.5, overlayColor: '#000000', overlayOpacity: 0, blur: 0 })), 'عید مبارک', '').mode, 'design', 'gradient designs still work');

  const publish = fs.readFileSync(path.join(root, 'js', 'card-studio-publish.js'), 'utf8');
  assert.match(publish, /type: isLibraryBackground \? 'library'/, 'the client sends library backgrounds by id');
  const adapter = fs.readFileSync(path.join(root, 'js', 'card-studio-handoff-adapter.js'), 'utf8');
  assert.match(adapter, /'library'/, 'the hand-off accepts library backgrounds');

  console.log('share remix library contract passed');
})().catch(error => { console.error(error); process.exit(1); });
