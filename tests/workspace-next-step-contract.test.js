const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const Registry = require(path.join(root, 'js', 'workspace-journey-registry.js'));
const NextStep = require(path.join(root, 'js', 'workspace-next-step.js'));
const runtime = fs.readFileSync(path.join(root, 'js', 'workspace-next-step.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css', 'workspace-next-step.css'), 'utf8');
const header = fs.readFileSync(path.join(root, 'site-header.js'), 'utf8');
const playwright = fs.readFileSync(path.join(root, 'playwright.config.js'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

assert.strictEqual(NextStep.MAX_VISIBLE, 3, 'Continue with must never expose more than three primary recommendations');
assert.deepStrictEqual(
  NextStep.SHARED_WORKSPACES,
  ['basic-writer', 'urdu-keyboard', 'rich-editor', 'text-cleaner', 'image-to-urdu-text', 'voice-typing', 'inpage-converter'],
  'Shared workspace ownership changed unexpectedly'
);
assert.deepStrictEqual(NextStep.CAPTURE_WORKSPACES, ['image-to-urdu-text', 'voice-typing', 'inpage-converter'], 'Slice F capture ownership changed unexpectedly');

const modes = Registry.list({ status: 'current' }).map(workspace => [workspace.id, NextStep.classifyWorkspace(workspace)]);
assert.ok(modes.every(([, mode]) => mode !== 'unavailable'), 'Every current workspace needs an intentional continuation or endpoint mode');
assert.strictEqual(NextStep.classifyWorkspace(Registry.get('card-studio')), 'embedded-endpoint', 'Card Studio completion should remain embedded in its owning workspace');
assert.strictEqual(NextStep.classifyWorkspace(Registry.get('invoice')), 'embedded-endpoint', 'Invoice completion should remain embedded in its owning workspace');
assert.strictEqual(NextStep.classifyWorkspace(Registry.get('image-to-urdu-text')), 'shared-recommendations', 'Image-to-text should use shared result continuation in Slice F');
assert.strictEqual(NextStep.classifyWorkspace(Registry.get('voice-typing')), 'shared-recommendations', 'Voice should use shared result continuation in Slice F');
assert.strictEqual(NextStep.classifyWorkspace(Registry.get('inpage-converter')), 'shared-recommendations', 'InPage should use shared result continuation in Slice F');

const emptyBasic = NextStep.buildModel('basic-writer', { hasContent: false });
assert.strictEqual(emptyBasic.visible.length, 0, 'Empty writer must not show continuation actions before the user has work');

const basic = NextStep.buildModel('basic-writer', { hasContent: true });
assert.deepStrictEqual(basic.visible.map(action => action.id), ['basic-to-rich', 'basic-to-card', 'basic-to-qr'], 'Basic Writer source priority must follow the registry');
assert.strictEqual(basic.more.length, 0, 'Basic Writer should not invent low-value overflow options');
assert.ok(basic.visible.every(action => action.href && action.technicalLabel), 'Recommendations need crawlable fallbacks and recognizable tool context');

// WU-PLAT-002H E2: short text (20–499 chars) shows Card as a visible second
// choice; Rich Editor stays first. Below 20 or from 500 chars only Rich shows.
const ids = list => list.map(action => action.id);
const shortSplit = NextStep.compactSplit(basic, 40);
assert.deepStrictEqual(ids(shortSplit.shown), ['basic-to-rich', 'basic-to-card'], 'Short text keeps Rich first and shows Card second');
assert.deepStrictEqual(ids(shortSplit.hidden), ['basic-to-qr'], 'Short text keeps QR behind More ways to continue');
assert.deepStrictEqual(ids(NextStep.compactSplit(basic, 19).shown), ['basic-to-rich'], 'Very short text shows only the primary action');
assert.deepStrictEqual(ids(NextStep.compactSplit(basic, 499).shown), ['basic-to-rich', 'basic-to-card'], 'Card stays visible up to 499 characters');
assert.deepStrictEqual(ids(NextStep.compactSplit(basic, 500).shown), ['basic-to-rich'], 'Substantial text shows only Rich Editor');
assert.deepStrictEqual(ids(NextStep.compactSplit(basic, 500).hidden), ['basic-to-card', 'basic-to-qr'], 'Substantial text keeps Card behind the disclosure');

const rich = NextStep.buildModel('rich-editor', { hasContent: true });
assert.deepStrictEqual(rich.visible.map(action => action.id), ['rich-to-card', 'rich-to-qr'], 'Rich Editor should recommend only true cross-workspace continuations');
assert.ok(rich.embedded.some(action => action.id === 'rich-export'), 'Rich Editor export must remain an embedded completion action');

const cleaner = NextStep.buildModel('text-cleaner', { hasContent: true });
assert.deepStrictEqual(cleaner.visible.map(action => action.id), ['cleaner-to-basic', 'cleaner-to-rich', 'cleaner-to-card'], 'Cleaner must show its three highest-priority registry actions');
assert.deepStrictEqual(cleaner.more.map(action => action.id), ['cleaner-to-qr'], 'Cleaner overflow should contain only the lower-priority QR transformation');

// The summary text goes through t() so the Urdu pages show it in Urdu.
assert.match(runtime, /<details class=\"wu-continue-more\"><summary>' \+ t\(compact \? 'More ways to continue' : 'More options'\) \+ '<\/summary>/, 'The overflow must be an accessible disclosure');
assert.match(runtime, /var compact = workspace\.id === 'basic-writer'/, 'Only the Basic Writer panel is compact; shared panels keep three visible actions');
assert.match(runtime, /demo\.nextElementSibling/, 'Basic Writer continuation must mount directly under the editor');
assert.match(runtime, /data-wu-continuity-target/, 'Shared actions must reuse the established v2 continuity target contract');
assert.match(runtime, /data-wu-journey-panel/, 'Shared panel must preserve the journey placement contract used by visual tests');
assert.match(runtime, /panel\.hidden = model\.visible\.length === 0/, 'Panel must be result/content-aware');
assert.match(runtime, /data-cleaner-continuity-actions/, 'Shared runtime must remove the retired duplicate Cleaner action row');
assert.match(runtime, /inPageProducesUnicode/, 'InPage shared continuation must distinguish Unicode from legacy output');
assert.match(runtime, /watchOcrResult/, 'OCR shared continuation must handle asynchronous result completion');
assert.doesNotMatch(css, /position\s*:\s*(?:fixed|sticky)/, 'Continue with panel must never interrupt authoring with fixed/sticky positioning');
assert.match(css, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/, 'Desktop panel should present at most three equal recommendations');
assert.match(css, /@media\(max-width:520px\)/, 'Mobile continuation layout is missing');
assert.match(header, /workspace-next-step\.js/, 'Shared shell must load contextual next steps on supported workspaces');
['/urdu-ocr', '/tools/urdu-voice-typing', '/tools/inpage-unicode-converter'].forEach(route => assert.ok(header.includes(`'${route}'`), `${route} must load Slice F continuation dependencies`));

const registryPos = header.indexOf("/js/workspace-journey-registry.js");
const handoffPos = header.indexOf("/js/workspace-handoff.js");
const continuityPos = header.indexOf("/js/core-continuity.js");
const nextStepPos = header.indexOf("/js/workspace-next-step.js");
assert.ok(registryPos >= 0 && handoffPos > registryPos && continuityPos > handoffPos && nextStepPos > continuityPos, 'Shared dependencies must load registry → handoff → continuity → renderer');
assert.match(playwright, /outcome-navigation\.spec\.js/, 'Slice D browser acceptance must be discoverable by Playwright');
assert.match(playwright, /workspace-next-step\.spec\.js/, 'Slice E browser acceptance must be discoverable by Playwright');
assert.match(playwright, /capture-continuity\.spec\.js/, 'Slice F browser acceptance must be discoverable by Playwright');
assert.match(sw, /js\/workspace-handoff\.js/, 'PWA shell must cache the v2 handoff dependency');
assert.match(sw, /js\/core-continuity\.js/, 'PWA shell must cache the continuity dependency');

console.log('Contextual workspace next-step contract passed.');