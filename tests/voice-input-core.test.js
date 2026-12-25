const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const voice = require('../js/voice-input-core.js');
const unified = require('../js/unified-urdu-input.js');

function fakeEnvironment(Recognition) {
  const documentListeners = Object.create(null);
  const windowListeners = Object.create(null);
  const document = {
    hidden: false,
    addEventListener(name, handler) { documentListeners[name] = handler; },
    removeEventListener(name, handler) { if (documentListeners[name] === handler) delete documentListeners[name]; }
  };
  const host = {
    SpeechRecognition: Recognition,
    document,
    addEventListener(name, handler) { windowListeners[name] = handler; },
    removeEventListener(name, handler) { if (windowListeners[name] === handler) delete windowListeners[name]; }
  };
  return { host, document, documentListeners, windowListeners };
}

function recognitionDouble() {
  const state = { constructed: 0, starts: 0, stops: 0, aborts: 0, instances: [] };
  class Recognition {
    constructor() {
      state.constructed += 1;
      state.instances.push(this);
    }
    start() {
      state.starts += 1;
      if (this.onstart) this.onstart();
    }
    stop() {
      state.stops += 1;
      if (this.onend) this.onend();
    }
    abort() {
      state.aborts += 1;
      if (this.onend) this.onend();
    }
    result(results, resultIndex = 0) {
      if (this.onresult) this.onresult({ results, resultIndex });
    }
    error(code) {
      if (this.onerror) this.onerror({ error: code, raw: 'must-not-escape' });
    }
  }
  return { Recognition, state };
}

function result(text, isFinal) {
  return { 0: { transcript: text }, isFinal: Boolean(isFinal), length: 1 };
}

function fakeTarget(value = '') {
  const events = [];
  return {
    value,
    selectionStart: value.length,
    selectionEnd: value.length,
    disabled: false,
    readOnly: false,
    events,
    ownerDocument: { defaultView: { Event: class Event { constructor(type, options) { this.type = type; this.bubbles = options.bubbles; } } } },
    setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; },
    dispatchEvent(event) { events.push(event.type); return true; },
    focus() { this.focused = true; }
  };
}

function fakeElement() {
  const listeners = Object.create(null);
  const attributes = Object.create(null);
  return {
    textContent: '',
    hidden: false,
    disabled: false,
    listeners,
    attributes,
    addEventListener(name, handler) { listeners[name] = handler; },
    removeEventListener(name, handler) { if (listeners[name] === handler) delete listeners[name]; },
    setAttribute(name, value) { attributes[name] = String(value); },
    click() { if (listeners.click) listeners.click(); }
  };
}

assert.equal(voice.recognitionConstructor({ SpeechRecognition: function Native() {} }).name, 'Native');
assert.equal(voice.recognitionConstructor({ webkitSpeechRecognition: function Webkit() {} }).name, 'Webkit');
assert.equal(voice.recognitionConstructor({}), null);

const noSideEffectDouble = recognitionDouble();
const noSideEffectEnvironment = fakeEnvironment(noSideEffectDouble.Recognition);
const idleController = voice.create({ host: noSideEffectEnvironment.host });
assert.equal(idleController.isSupported(), true);
assert.equal(noSideEffectDouble.state.constructed, 0, 'creating/importing controller must not construct or start recognition');
assert.equal(noSideEffectDouble.state.starts, 0, 'page initialization must not request microphone access');
idleController.destroy();

const insertCases = [
  ['', 0, 0, 'السلام علیکم', 'السلام علیکم', 12],
  ['دنیا', 0, 0, 'سلام', 'سلام دنیا', 5],
  ['آج اچھا ہے', 3, 3, 'موسم', 'آج موسم اچھا ہے', 8],
  ['آج موسم', 7, 7, 'بہت اچھا ہے', 'آج موسم بہت اچھا ہے', 19],
  ['آج موسم اچھا ہے', 8, 12, 'بہت اچھا', 'آج موسم بہت اچھا ہے', 16]
];
insertCases.forEach(([value, start, end, insertion, expected, caret]) => {
  assert.deepEqual(
    unified.insertTextAtSelection(value, start, end, insertion),
    { value: expected, selectionStart: caret, selectionEnd: caret }
  );
});
assert.equal(unified.insertTextAtSelection('سلام، دنیا', 5, 5, 'friend 123').value, 'سلام، friend 123 دنیا');
assert.equal(unified.insertTextAtSelection('Hello دنیا 123', 6, 10, 'اردو text').value, 'Hello اردو text 123');
assert.equal(unified.insertTextAtSelection('سلام دنیا', 4, 4, '،').value, 'سلام، دنیا', 'punctuation insertion must not gain a leading space');

const target = fakeTarget('آج موسم اچھا ہے');
target.selectionStart = 8;
target.selectionEnd = 12;
const adapter = unified.createTextControlAdapter(target);
const inserted = adapter.insertText('بہت اچھا');
assert.equal(target.value, 'آج موسم بہت اچھا ہے');
assert.equal(target.selectionStart, inserted.selectionStart);
assert.deepEqual(target.events, ['input', 'change']);

const lifecycleDouble = recognitionDouble();
const lifecycleEnvironment = fakeEnvironment(lifecycleDouble.Recognition);
const committed = [];
const interim = [];
const errors = [];
const states = [];
const liveTarget = fakeTarget('پہلا متن');
const liveAdapter = unified.createTextControlAdapter(liveTarget);
const controller = voice.create({
  host: lifecycleEnvironment.host,
  onState: state => states.push(state),
  onInterim: text => interim.push(text),
  onFinal: text => { committed.push(text); liveAdapter.insertText(text); },
  onError: category => errors.push(category)
});

assert.equal(controller.start(), true);
assert.equal(lifecycleDouble.state.constructed, 1);
const recognition = lifecycleDouble.state.instances[0];
assert.equal(recognition.lang, 'ur-PK');
assert.equal(recognition.continuous, true);
assert.equal(recognition.interimResults, true);
assert.equal(recognition.maxAlternatives, 1);
recognition.result([result('عارضی متن', false)]);
assert.equal(liveTarget.value, 'پہلا متن', 'interim speech must not commit');
assert.equal(interim.at(-1), 'عارضی متن');

const firstFinalResult = result('نیا متن', true);
recognition.result([firstFinalResult]);
recognition.result([firstFinalResult]);
assert.deepEqual(committed, ['نیا متن'], 'same final result slot must commit exactly once');
assert.equal(liveTarget.value, 'پہلا متن نیا متن');

liveTarget.value = 'دستی ترمیم محفوظ';
liveTarget.selectionStart = liveTarget.value.length;
liveTarget.selectionEnd = liveTarget.value.length;
controller.stop();
controller.start();
recognition.result([result('اگلا جملہ', true)]);
assert.equal(liveTarget.value, 'دستی ترمیم محفوظ اگلا جملہ', 'final speech must use current target state after manual edits');
assert.deepEqual(committed, ['نیا متن', 'اگلا جملہ'], 'new sessions may commit a new result at the same result index');

recognition.error('not-allowed');
recognition.error('no-speech');
recognition.error('audio-capture');
recognition.error('network');
recognition.error('language-not-supported');
assert.deepEqual(errors, ['permission-denied', 'no-speech', 'audio-capture', 'network', 'language-not-supported']);
assert.ok(states.includes('listening'));

lifecycleEnvironment.document.hidden = true;
lifecycleEnvironment.documentListeners.visibilitychange();
assert.equal(lifecycleDouble.state.stops, 2, 'hidden page must stop active recognition');
controller.start();
lifecycleEnvironment.windowListeners.pagehide();
assert.equal(lifecycleDouble.state.aborts, 1, 'page navigation must abort active recognition');
controller.start();
controller.destroy();
assert.equal(lifecycleDouble.state.aborts, 2, 'destroy must abort active recognition');
assert.equal(lifecycleEnvironment.documentListeners.visibilitychange, undefined, 'destroy must remove visibility cleanup listener');
assert.equal(lifecycleEnvironment.windowListeners.pagehide, undefined, 'destroy must remove navigation cleanup listener');

const embeddedDouble = recognitionDouble();
const embeddedEnvironment = fakeEnvironment(embeddedDouble.Recognition);
const embeddedTarget = fakeTarget('آج موسم اچھا ہے');
embeddedTarget.selectionStart = 8;
embeddedTarget.selectionEnd = 12;
const embeddedElements = {
  root: fakeElement(),
  methodButton: fakeElement(),
  methodLabel: fakeElement(),
  startButton: fakeElement(),
  stopButton: fakeElement(),
  status: fakeElement(),
  notice: fakeElement(),
  interim: fakeElement()
};
let embeddedFinals = 0;
let embeddedLocale = 'en';
const embeddedController = unified.createVoiceInputController({
  voiceApi: voice,
  host: embeddedEnvironment.host,
  locale: () => embeddedLocale,
  adapter: unified.createTextControlAdapter(embeddedTarget),
  elements: embeddedElements,
  onFinal() { embeddedFinals += 1; }
});
assert.equal(embeddedController.isSupported(), true);
assert.equal(embeddedDouble.state.constructed, 0, 'embedded voice setup must not construct recognition or request permission');
assert.equal(embeddedElements.status.textContent, 'Ready');
assert.equal(embeddedElements.methodLabel.textContent, 'Speak Urdu');
embeddedElements.startButton.click();
assert.equal(embeddedDouble.state.constructed, 1, 'recognition must be constructed only after Start');
assert.equal(embeddedDouble.state.starts, 1);
assert.equal(embeddedElements.status.textContent, 'Listening…');
const embeddedRecognition = embeddedDouble.state.instances[0];
embeddedRecognition.result([result('عارضی', false)]);
assert.equal(embeddedTarget.value, 'آج موسم اچھا ہے', 'embedded interim speech must stay outside document state');
assert.equal(embeddedElements.interim.textContent, 'عارضی');
embeddedRecognition.result([result('بہت اچھا', true)]);
assert.equal(embeddedTarget.value, 'آج موسم بہت اچھا ہے');
assert.equal(embeddedFinals, 1);
assert.equal(embeddedElements.status.textContent, 'Text added');
embeddedElements.stopButton.click();
embeddedTarget.value = 'دستی درستگی محفوظ';
embeddedTarget.selectionStart = embeddedTarget.value.length;
embeddedTarget.selectionEnd = embeddedTarget.value.length;
embeddedElements.startButton.click();
embeddedRecognition.result([result('اگلا جملہ', true)]);
assert.equal(embeddedTarget.value, 'دستی درستگی محفوظ اگلا جملہ', 'manual correction must survive the next embedded voice segment');
embeddedRecognition.error('not-allowed');
assert.equal(embeddedElements.status.textContent, 'Permission blocked');
embeddedLocale = 'ur';
embeddedController.refreshLocale();
assert.equal(embeddedElements.methodLabel.textContent, 'بول کر اردو لکھیں');
assert.equal(embeddedElements.status.textContent, 'مائیک کی اجازت مسدود ہے');
embeddedController.destroy();
assert.equal(embeddedElements.startButton.listeners.click, undefined, 'destroy must remove embedded Start listener');

const unsupported = voice.create({ host: fakeEnvironment(null).host });
assert.equal(unsupported.isSupported(), false);
assert.equal(unsupported.start(), false);
unsupported.destroy();

assert.equal(voice.errorCategory('service-not-allowed'), 'permission-denied');
assert.equal(voice.errorCategory('aborted'), 'aborted');
assert.equal(voice.errorCategory('unexpected-browser-value'), 'unknown');


// --- Network errors carry honest context; a silent start is not left hanging ---
{
  const { Recognition, state } = recognitionDouble();
  const env = fakeEnvironment(Recognition);
  env.host.navigator = { onLine: true };
  const errors = [];
  const ends = [];
  const core = voice.create({ host: env.host, onError: (category, info) => errors.push({ category, info }), onEnd: () => ends.push(1), onFinal: () => {} });
  core.start();
  state.instances[0].error('network');
  assert.deepEqual(errors[0], { category: 'network', info: { offline: false, repeat: false, timeout: false } }, 'first online network error: browser speech service, not a repeat');
  state.instances[0].onend();
  core.start();
  state.instances[0].error('network');
  assert.equal(errors[1].info.repeat, true, 'a second network error in a row is reported as a repeat');
  state.instances[0].onend();
  core.start();
  state.instances[0].result([result('کام کر رہا ہے', true)]);
  core.stop();
  core.start();
  state.instances[0].error('network');
  assert.equal(errors[2].info.repeat, false, 'recognised speech resets the repeat count');
  env.host.navigator.onLine = false;
  state.instances[0].onend();
  core.start();
  state.instances[0].error('network');
  assert.equal(errors[3].info.offline, true, 'an offline browser is reported as offline');
  core.destroy();
}
{
  const timers = [];
  const cleared = [];
  class SilentRecognition {
    start() {}
    stop() {}
    abort() {}
  }
  const env = fakeEnvironment(SilentRecognition);
  env.host.setTimeout = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
  env.host.clearTimeout = (id) => cleared.push(id);
  const errors = [];
  const states = [];
  let ended = 0;
  const core = voice.create({ host: env.host, onError: (category, info) => errors.push({ category, info }), onState: (s) => states.push(s), onEnd: () => { ended += 1; } });
  assert.equal(core.start(), true);
  assert.equal(timers.length, 1, 'starting schedules a start watchdog');
  assert.ok(timers[0].ms >= 5000 && timers[0].ms <= 10000, 'watchdog waits several seconds, not instantly');
  timers[0].fn();
  assert.equal(errors.length, 1, 'a start with no response is reported once');
  assert.equal(errors[0].category, 'start-failed');
  assert.equal(errors[0].info.timeout, true);
  assert.equal(ended, 1, 'the UI is released after a silent start');
  assert.equal(core.isActive(), false);
  assert.equal(core.start(), true, 'the writer can try again after a silent start');
  core.destroy();
}
{
  // A normal start clears the watchdog.
  const timers = [];
  const cleared = [];
  const { Recognition } = recognitionDouble();
  const env = fakeEnvironment(Recognition);
  env.host.setTimeout = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
  env.host.clearTimeout = (id) => cleared.push(id);
  const errors = [];
  const core = voice.create({ host: env.host, onError: (category) => errors.push(category) });
  core.start();
  assert.deepEqual(cleared, [1], 'onstart clears the watchdog');
  core.destroy();
}
{
  // Writers show offline, service and repeat guidance in English and Urdu.
  const { Recognition, state } = recognitionDouble();
  const env = fakeEnvironment(Recognition);
  env.host.navigator = { onLine: true };
  const el = () => ({ textContent: '', hidden: false, disabled: false, attrs: {}, listeners: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(n, h) { this.listeners[n] = h; }, removeEventListener(n) { delete this.listeners[n]; }, click() { if (this.listeners.click) this.listeners.click(); } });
  const elements = { root: el(), startButton: el(), stopButton: el(), status: el(), notice: el(), interim: el(), methodLabel: el() };
  let currentLocale = 'en';
  const controller = unified.createVoiceInputController({ voiceApi: voice, adapter: unified.createTextControlAdapter(fakeTarget('')), host: env.host, document: env.document, Recognition, elements, locale: () => currentLocale });
  elements.startButton.click();
  state.instances[0].error('network');
  assert.match(elements.notice.textContent, /speech service/, 'online network error explains the browser speech service');
  assert.match(elements.notice.textContent, /Brave/, 'names a known browser without speech support');
  state.instances[0].onend();
  elements.startButton.click();
  state.instances[0].error('network');
  assert.match(elements.notice.textContent, /English letters/, 'a repeat leads with the typing alternative');
  assert.doesNotMatch(elements.notice.textContent, /^Try again/, 'a repeat does not lead with try again');
  state.instances[0].onend();
  env.host.navigator.onLine = false;
  elements.startButton.click();
  state.instances[0].error('network');
  assert.match(elements.notice.textContent, /offline/i, 'offline is named as offline');
  currentLocale = 'ur';
  controller.refreshLocale();
  assert.match(elements.notice.textContent, /آف لائن/, 'offline guidance has Urdu copy');
  controller.destroy();
}
{
  // A connection drop in the middle of working dictation reconnects once by
  // itself and keeps the text (production, Nov-Dec 2026: 199 of 212 network
  // errors came while voice was already adding text).
  const { Recognition, state } = recognitionDouble();
  const env = fakeEnvironment(Recognition);
  env.host.navigator = { onLine: true };
  const timers = [];
  env.host.setTimeout = (fn, ms) => { timers.push({ fn, ms, done: false }); return timers.length; };
  env.host.clearTimeout = (id) => { if (timers[id - 1]) timers[id - 1].done = true; };
  const runReconnect = () => {
    const pending = timers.filter(t => !t.done && t.ms >= 500 && t.ms <= 3000);
    assert.equal(pending.length, 1, 'exactly one reconnect is scheduled');
    pending[0].done = true;
    pending[0].fn();
  };
  const el = () => ({ textContent: '', hidden: false, disabled: false, attrs: {}, listeners: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(n, h) { this.listeners[n] = h; }, removeEventListener(n) { delete this.listeners[n]; }, click() { if (this.listeners.click) this.listeners.click(); } });
  const elements = { root: el(), startButton: el(), stopButton: el(), status: el(), notice: el(), interim: el(), methodLabel: el() };
  const target = fakeTarget('');
  let currentLocale = 'en';
  let starts = 0;
  const errors = [];
  const controller = unified.createVoiceInputController({ voiceApi: voice, adapter: unified.createTextControlAdapter(target), host: env.host, document: env.document, Recognition, elements, locale: () => currentLocale, onStart: () => { starts += 1; }, onError: (category) => errors.push(category) });
  const recognition = () => state.instances[state.instances.length - 1];

  elements.startButton.click();
  recognition().result([result('پہلا جملہ', true)]);
  recognition().error('network');
  assert.deepEqual(errors, ['network'], 'the drop is still reported to telemetry as a network error');
  assert.equal(elements.status.textContent, 'Reconnecting…', 'the writer sees that voice is reconnecting');
  assert.match(elements.notice.textContent, /text is kept/, 'the writer is told the text is kept');
  assert.doesNotMatch(elements.notice.textContent, /Brave|Chrome/, 'a drop in a working browser does not blame the browser');
  recognition().onend();
  assert.equal(elements.stopButton.hidden, false, 'Stop stays available while reconnecting');
  const startsBefore = state.starts;
  runReconnect();
  assert.equal(state.starts, startsBefore + 1, 'voice restarts by itself');
  assert.equal(starts, 1, 'the automatic restart is not counted as a new start by the writer');
  assert.equal(elements.status.textContent, 'Listening…');
  recognition().result([result('دوسرا جملہ', true)]);
  assert.equal(target.value, 'پہلا جملہ دوسرا جملہ', 'dictation carries on after the reconnect');

  // A later drop, after more text, reconnects again.
  recognition().error('network');
  recognition().onend();
  runReconnect();
  assert.equal(elements.status.textContent, 'Listening…', 'each drop after new text gets its own reconnect');

  // If the reconnect itself fails before any new text, voice stops with honest copy.
  recognition().result([result('تیسرا جملہ', true)]);
  recognition().error('network');
  assert.equal(elements.status.textContent, 'Reconnecting…');
  recognition().onend();
  runReconnect();
  recognition().error('network');
  recognition().onend();
  assert.equal(timers.filter(t => !t.done && t.ms >= 500 && t.ms <= 3000).length, 0, 'a failed reconnect is not retried again');
  assert.equal(elements.startButton.hidden, false, 'Start is shown again');
  assert.match(elements.notice.textContent, /lost its connection/, 'the writer is told the connection was lost');
  assert.match(elements.notice.textContent, /text is kept/);
  assert.doesNotMatch(elements.notice.textContent, /Brave|in this browser/, 'a browser that was working is not blamed');
  currentLocale = 'ur';
  controller.refreshLocale();
  assert.match(elements.notice.textContent, /متن محفوظ ہے/, 'connection-lost guidance has Urdu copy');
  currentLocale = 'en';

  // Pressing Stop while waiting to reconnect cancels it.
  elements.startButton.click();
  recognition().result([result('تیسرا', true)]);
  recognition().error('network');
  recognition().onend();
  const before = state.starts;
  elements.stopButton.click();
  assert.equal(timers.filter(t => !t.done && t.ms >= 500 && t.ms <= 3000).length, 0, 'Stop cancels the pending reconnect');
  assert.equal(state.starts, before, 'voice does not restart after Stop');
  assert.equal(elements.startButton.hidden, false);

  // Leaving the tab while waiting to reconnect does not reopen the microphone.
  elements.startButton.click();
  recognition().result([result('چوتھا', true)]);
  recognition().error('network');
  recognition().onend();
  env.document.hidden = true;
  const beforeHidden = state.starts;
  runReconnect();
  assert.equal(state.starts, beforeHidden, 'no restart in a hidden tab');
  assert.equal(elements.startButton.hidden, false);
  env.document.hidden = false;
  controller.destroy();
}
{
  // No reconnect when voice never added text, or when the browser is offline.
  const { Recognition, state } = recognitionDouble();
  const env = fakeEnvironment(Recognition);
  env.host.navigator = { onLine: true };
  const timers = [];
  env.host.setTimeout = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
  env.host.clearTimeout = () => {};
  const el = () => ({ textContent: '', hidden: false, disabled: false, attrs: {}, listeners: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(n, h) { this.listeners[n] = h; }, removeEventListener(n) { delete this.listeners[n]; }, click() { if (this.listeners.click) this.listeners.click(); } });
  const elements = { root: el(), startButton: el(), stopButton: el(), status: el(), notice: el(), interim: el(), methodLabel: el() };
  const controller = unified.createVoiceInputController({ voiceApi: voice, adapter: unified.createTextControlAdapter(fakeTarget('')), host: env.host, document: env.document, Recognition, elements, locale: () => 'en' });
  elements.startButton.click();
  state.instances[0].error('network');
  state.instances[0].onend();
  assert.equal(timers.filter(t => t.ms >= 500 && t.ms <= 3000).length, 0, 'a browser that never produced text is not retried');
  assert.match(elements.notice.textContent, /speech service/, 'the existing speech-service guidance still applies');
  elements.startButton.click();
  state.instances[0].result([result('متن', true)]);
  env.host.navigator.onLine = false;
  state.instances[0].error('network');
  state.instances[0].onend();
  assert.equal(timers.filter(t => t.ms >= 500 && t.ms <= 3000).length, 0, 'an offline browser is not retried');
  assert.match(elements.notice.textContent, /offline/i);
  controller.destroy();
}

// The Rich Editor uses the same spacing rule as text fields (18 Dec 2026).
assert.equal(unified.spaceAround('پہلا جملہ', 'دوسرا', ''), ' دوسرا', 'a phrase after a word gets a leading space');
assert.equal(unified.spaceAround('پہلا' + String.fromCharCode(160), 'دوسرا', ''), 'دوسرا', 'a no-break space before the caret counts as a space');
assert.equal(unified.spaceAround('', 'جناب', 'السلام'), 'جناب ', 'a phrase before a word gets a trailing space');
assert.equal(unified.spaceAround('شکریہ', '۔', ''), '۔', 'closing punctuation attaches to the word before it');
assert.equal(unified.spaceAround('', 'متن', ''), 'متن', 'an empty paragraph gets no spaces');

const root = path.join(__dirname, '..');
const coreSource = fs.readFileSync(path.join(root, 'js', 'voice-input-core.js'), 'utf8');
const adapterSource = fs.readFileSync(path.join(root, 'js', 'unified-urdu-input.js'), 'utf8');
for (const source of [coreSource, adapterSource]) {
  assert.doesNotMatch(source, /fetch\s*\(|XMLHttpRequest|sendBeacon|\/api\//, 'shared input modules must have no telemetry or network sink');
  assert.doesNotMatch(source, /getUserMedia\s*\(/, 'shared input modules must use browser recognition without recording audio');
}

{
  // A blocked microphone names where the setting lives in this browser.
  // Production Dec 2026: blocked microphones were the top dead start in the
  // writers (81 in 30 days), and they only said "allow it in settings".
  const UA = {
    android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36',
    ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
    iosChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/139.0.0.0 Mobile/15E148 Safari/604.1',
    facebook: 'Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/139.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.0;]',
    instagramIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0',
    ipadDesktop: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
    desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
  };
  assert.equal(voice.browserKind({ userAgent: UA.android }), 'android');
  assert.equal(voice.browserKind({ userAgent: UA.ios }), 'ios');
  assert.equal(voice.browserKind({ userAgent: UA.iosChrome }), 'ios-app');
  assert.equal(voice.browserKind({ userAgent: UA.facebook }), 'in-app');
  assert.equal(voice.browserKind({ userAgent: UA.instagramIos }), 'in-app');
  assert.equal(voice.browserKind({ userAgent: UA.ipadDesktop, maxTouchPoints: 5 }), 'ios', 'iPad reporting a Mac user agent is still iOS');
  assert.equal(voice.browserKind({ userAgent: UA.ipadDesktop, maxTouchPoints: 0 }), 'desktop');
  assert.equal(voice.browserKind({ userAgent: UA.desktop }), 'desktop');
  assert.equal(voice.browserKind(null), 'desktop');

  const el = () => ({ textContent: '', hidden: false, disabled: false, attrs: {}, listeners: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(n, h) { this.listeners[n] = h; }, removeEventListener(n) { delete this.listeners[n]; }, click() { if (this.listeners.click) this.listeners.click(); } });
  function blockedNotice(userAgent, locale) {
    const { Recognition, state } = recognitionDouble();
    const env = fakeEnvironment(Recognition);
    env.host.navigator = { onLine: true, userAgent };
    const elements = { root: el(), startButton: el(), stopButton: el(), status: el(), notice: el(), interim: el(), methodLabel: el() };
    const controller = unified.createVoiceInputController({ voiceApi: voice, adapter: unified.createTextControlAdapter(fakeTarget('')), host: env.host, document: env.document, Recognition, elements, locale: () => locale || 'en' });
    elements.startButton.click();
    state.instances[0].error('not-allowed');
    const result = { status: elements.status.textContent, notice: elements.notice.textContent };
    controller.destroy();
    return result;
  }
  const android = blockedNotice(UA.android);
  assert.equal(android.status, 'Permission blocked');
  assert.match(android.notice, /site controls icon/);
  assert.match(android.notice, /Microphone to Allow/);
  assert.match(blockedNotice(UA.ios).notice, /Website Settings → Microphone → Allow/);
  assert.match(blockedNotice(UA.ios).notice, /Settings → Apps → Safari → Microphone/);
  assert.match(blockedNotice(UA.iosChrome).notice, /choose this browser and turn on Microphone/);
  assert.match(blockedNotice(UA.facebook).notice, /built-in browser blocks voice typing/);
  assert.match(blockedNotice(UA.facebook).notice, /Copy your text first/);
  assert.match(blockedNotice(UA.desktop).notice, /icon beside the address bar/);
  assert.match(blockedNotice(UA.android, 'ur').notice, /Site controls/);
  assert.match(blockedNotice(UA.android, 'ur').notice, /مائیک مسدود ہے/);
  assert.match(blockedNotice(UA.facebook, 'ur').notice, /اندرونی براؤزر/);
  for (const ua of Object.values(UA)) {
    assert.match(blockedNotice(ua).notice, /Start voice typing|Copy your text first/, 'every blocked-mic note says what to do next');
  }

  // In an in-app browser without speech recognition, the unavailable note
  // says to open the page in a real browser.
  const env = fakeEnvironment(null);
  env.host.navigator = { onLine: true, userAgent: UA.facebook };
  const elements = { root: el(), startButton: el(), stopButton: el(), status: el(), notice: el(), interim: el(), methodLabel: el(), methodButton: el() };
  const inApp = unified.createVoiceInputController({ voiceApi: voice, adapter: unified.createTextControlAdapter(fakeTarget('')), host: env.host, document: env.document, elements, locale: () => 'en' });
  assert.equal(inApp.isSupported(), false);
  assert.equal(elements.status.textContent, 'Voice unavailable');
  assert.match(elements.notice.textContent, /Open this page in Chrome or Safari/);
  assert.match(elements.methodButton.attrs.title, /Open this page in Chrome or Safari/);
  inApp.destroy();
  const plainEnv = fakeEnvironment(null);
  plainEnv.host.navigator = { onLine: true, userAgent: UA.desktop };
  const plainElements = { root: el(), startButton: el(), stopButton: el(), status: el(), notice: el(), interim: el(), methodLabel: el(), methodButton: el() };
  unified.createVoiceInputController({ voiceApi: voice, adapter: unified.createTextControlAdapter(fakeTarget('')), host: plainEnv.host, document: plainEnv.document, elements: plainElements, locale: () => 'en' }).destroy();
  assert.match(plainElements.notice.textContent, /unavailable in this browser/);
}

console.log('Shared Urdu voice core and target adapter tests passed.');
