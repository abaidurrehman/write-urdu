'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Voice 'network' errors were the largest voice failure (about 20% of starts
// in the 30 days to 2026-12-06). The copy blamed the internet connection even
// when the browser has no speech service, so retries could never work.
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const page = read('js/urdu-voice-typing.js');
for (const key of ['network-offline', 'network-service', 'network-repeat', 'start-timeout']) {
  assert.match(page, new RegExp(`'${key}': \{ en: '[^']+', ur: '[^']+' \}`), `Voice Typing page has English and Urdu copy for ${key}`);
}
assert.match(page, /if \(category === 'network'\) return info\.offline \? 'network-offline' : \(info\.repeat \? 'network-repeat' : 'network-service'\);/, 'Voice Typing page chooses offline, service or repeat guidance');
assert.match(page, /'network-repeat': \{ en: 'Voice typing isn’t working in this browser right now\. Type Urdu with English letters/, 'a repeated failure leads with the typing alternative, not another retry');

const translator = read('js/voice-translator-core.js');
assert.match(translator, /category === 'network' && info\.offline/, 'voice translator separates offline');
assert.match(translator, /category === 'network' && info\.repeat/, 'voice translator stops asking to retry after repeats');
assert.match(read('js/urdu-english-voice-translator.js'), /core\.friendlyVoiceError\(category, info\)/, 'translator passes error context through');

const core = read('js/voice-input-core.js');
assert.match(core, /START_TIMEOUT_MS = Number\(options\.startTimeoutMs\) > 0 \? Number\(options\.startTimeoutMs\) : 8000;/, 'silent starts are released after 8 seconds');
assert.doesNotMatch(core, /navigator\.userAgent/, 'no browser sniffing: guidance follows the actual error');

console.log('voice network guidance contract passed');
