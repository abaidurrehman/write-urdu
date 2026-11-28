// WU-UXR-002 Slice M (CARD-UX-017): the WhatsApp Status and Instagram makers start on a designer
// background in Nastaliq whose text area sits inside the platform safe area.
const assert = require('node:assert/strict');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const social = require(path.join(root, 'js', 'social-maker-core.js'));
const core = require(path.join(root, 'js', 'card-studio-core.js'));
const registry = require(path.join(root, 'js', 'card-background-registry.js'));

for (const mode of ['whatsapp', 'instagram']) {
  const config = social.getMode(mode);
  assert.ok(config.designerBackgroundId, mode + ' names a designer background');
  const background = registry.getBackgroundById(config.designerBackgroundId);
  assert.ok(background, mode + ' background exists in the registry');
  assert.equal(config.font, 'Noto Nastaliq Urdu', mode + ' starts in Nastaliq');

  const project = social.applyDefaults(core, core.createDefaultCardProject(''), mode);
  assert.equal(project.text.fontFamily, 'Noto Nastaliq Urdu', mode + ' default text is Nastaliq');
  assert.equal(project.background.pendingLibraryId, config.designerBackgroundId, mode + ' asks for its designer background');
  assert.equal(project.presetId, config.defaultPreset);

  // The designer text area (fractions of the card) must sit inside the platform safe area (pixels).
  const preset = core.PRESETS.find(item => item.id === config.defaultPreset);
  const safe = social.getSafeArea(mode, preset);
  const area = background.safeArea;
  assert.ok(area.top * preset.height >= safe.top, mode + ': designer text area starts below the platform top margin');
  assert.ok(area.bottom * preset.height >= safe.bottom, mode + ': designer text area ends above the platform bottom margin');
  assert.ok(area.left * preset.width >= safe.left && area.right * preset.width >= safe.right, mode + ': designer text area stays inside the side margins');

  // Incoming text is still used as-is.
  assert.equal(social.applyDefaults(core, core.createDefaultCardProject(''), mode, 'میرا متن').text.value, 'میرا متن');
}
assert.equal(social.getMode('instagram').defaultPreset, 'portrait', 'Instagram starts as a 1080×1350 portrait post');

console.log('social maker parity contract passed');
