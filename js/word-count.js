(function (root, document) {
    'use strict';

    // Counts how many Urdu words people add with the site's tools, and how they
    // added them (typed, spoken or pasted). Only three numbers leave the page,
    // once when it is hidden or closed: never the writing itself.
    if (!root || !document || root.WriteUrduWordCount) return;

    var ENDPOINT = '/api/events';
    var SESSION_KEY = 'write-urdu:telemetry-session:v1';
    var VISIT_LIMIT = 5000;
    var KEY_WINDOW_MS = 2000;
    var VOICE_WINDOW_MS = 2500;
    var PASTE_WINDOW_MS = 1500;
    var SETTLE_MS = 250;
    var LATE_CHECK_MS = 900;
    // Nobody types or speaks this many words between two checks a fraction of a
    // second apart: a jump that large is restored or inserted text, not writing.
    var STEP_LIMIT = { typed: 20, voice: 80 };
    var MODIFIER_KEYS = /^(Control|Meta|Alt|AltGraph|Shift|CapsLock|OS|Fn)$/;
    var URDU_LETTER = /[\u0621-\u064A\u0679-\u06D3\u06D5\u0750-\u077F]/;
    var TOOLS = {
        '/': 'basic_editor',
        '/urdu-editor': 'rich_editor',
        '/urdu-keyboard': 'urdu_keyboard',
        '/urdu-card-studio': 'card_studio',
        '/urdu-card-gallery': 'card_gallery',
        '/urdu-cards': 'urdu_cards',
        '/stylish-urdu-text-generator': 'stylish_text',
        '/urdu-name-art-maker': 'name_art',
        '/urdu-whatsapp-status-maker': 'whatsapp_status',
        '/urdu-instagram-post-maker': 'instagram_post',
        '/urdu-invoice-generator': 'invoice_generator',
        '/qr-code-generator': 'qr_generator',
        '/urdu-wedding-invitation-maker': 'wedding_invitation',
        '/tools/urdu-voice-typing': 'voice_typing',
        '/urdu-typing-practice': 'typing_practice',
        '/tools/inpage-unicode-converter': 'inpage_converter',
        '/urdu-ocr': 'image_to_text',
        '/urdu-text-cleaner': 'text_cleaner',
        '/urdu-bill-generator': 'bill_generator',
        '/roman-urdu-transliteration': 'roman_converter',
        '/tools/urdu-text-to-speech': 'text_to_speech',
        '/urdu-writing-templates': 'writing_templates',
        '/tools/audio-to-text-translator': 'audio_translator',
        '/tools/urdu-english-voice-translator': 'voice_translator',
        '/tools/english-to-urdu-document-translator': 'document_translator'
    };

    var totals = { typed: 0, voice: 0, pasted: 0 };
    var states = typeof root.WeakMap === 'function' ? new root.WeakMap() : null;
    var watchedDocuments = [];
    var lastVoiceAt = -Infinity;

    function now() {
        return Date.now();
    }

    function countWords(text) {
        var tokens = String(text || '').split(/\s+/);
        var count = 0;
        for (var i = 0; i < tokens.length; i++) if (URDU_LETTER.test(tokens[i])) count++;
        return count;
    }

    function normalizedPath(value) {
        var route = root.WriteUrduLocaleRoute;
        if (route && typeof route.productPath === 'function') {
            try { return route.productPath(value || '/'); } catch (error) {}
        }
        var path = String(value || '/').split('?')[0].split('#')[0].replace(/\.html$/i, '').replace(/\/+$/, '') || '/';
        path = path.replace(/^\/urdu(?=\/|$)/i, '') || '/';
        if (path === '/index') path = '/';
        return /^\/[a-z0-9\/-]*$/i.test(path) ? path : '/';
    }

    function currentLocale() {
        var route = root.WriteUrduLocaleRoute;
        if (route && typeof route.locale === 'function') {
            try { return route.locale(root.location.pathname) === 'ur' ? 'ur' : 'en'; } catch (error) {}
        }
        return /^\/urdu(?:\/|$)/i.test(String(root.location.pathname || '/')) ? 'ur' : 'en';
    }

    function deviceClass() {
        var width = Math.max(document.documentElement.clientWidth || 0, root.innerWidth || 0);
        if (width < 600) return 'mobile';
        if (width < 1024) return 'tablet';
        return 'desktop';
    }

    function randomId() {
        if (root.crypto && typeof root.crypto.randomUUID === 'function') return root.crypto.randomUUID();
        var bytes = new Uint8Array(16);
        if (root.crypto && typeof root.crypto.getRandomValues === 'function') root.crypto.getRandomValues(bytes);
        else for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
        return Array.prototype.map.call(bytes, function (value) { return (value < 16 ? '0' : '') + value.toString(16); }).join('');
    }

    function sessionId() {
        try {
            var existing = root.sessionStorage.getItem(SESSION_KEY);
            if (existing) return existing;
            var created = randomId();
            root.sessionStorage.setItem(SESSION_KEY, created);
            return created;
        } catch (error) {
            return randomId();
        }
    }

    function isWritingField(node) {
        if (!node || node.nodeType !== 1) return false;
        var tag = node.tagName;
        if (tag === 'TEXTAREA') return !node.readOnly && !node.disabled;
        if (tag === 'INPUT') {
            var type = String(node.type || 'text').toLowerCase();
            return (type === 'text' || type === 'search') && !node.readOnly && !node.disabled;
        }
        return !!node.isContentEditable;
    }

    function fieldFor(node) {
        while (node && node.nodeType === 1) {
            if (isWritingField(node)) {
                // A contenteditable region counts as one field: its outermost editable root.
                if (node.isContentEditable && node.tagName !== 'TEXTAREA' && node.tagName !== 'INPUT') {
                    while (node.parentElement && node.parentElement.isContentEditable) node = node.parentElement;
                }
                return node;
            }
            node = node.parentElement;
        }
        return null;
    }

    function textOf(field) {
        if (field.tagName === 'TEXTAREA' || field.tagName === 'INPUT') return field.value;
        return field.innerText || field.textContent || '';
    }

    function stateFor(field) {
        if (!states) return null;
        var state = states.get(field);
        if (!state) {
            // Whatever is already in the box when we first see it was not added now.
            state = { base: countWords(textOf(field)), keyAt: -Infinity, pasteAt: -Infinity, undoAt: -Infinity, timer: null, lateTimer: null };
            states.set(field, state);
        }
        return state;
    }

    function kindFor(state, at) {
        // Undo and redo bring back old words: nothing new was written.
        if (at - state.undoAt <= KEY_WINDOW_MS) return null;
        if (at - state.pasteAt <= PASTE_WINDOW_MS) return 'pasted';
        if (at - lastVoiceAt <= VOICE_WINDOW_MS) return 'voice';
        if (at - state.keyAt <= KEY_WINDOW_MS) return 'typed';
        return null;
    }

    function measure(field) {
        var state = stateFor(field);
        if (!state) return;
        var count = countWords(textOf(field));
        var added = count - state.base;
        state.base = count;
        if (added <= 0) return;
        // A sample, template, restored draft or tool result is not the person writing.
        var kind = kindFor(state, now());
        if (!kind) return;
        if (STEP_LIMIT[kind] && added > STEP_LIMIT[kind]) return;
        totals[kind] = Math.min(VISIT_LIMIT, totals[kind] + added);
    }

    function schedule(field) {
        var state = stateFor(field);
        if (!state) return;
        root.clearTimeout(state.timer);
        root.clearTimeout(state.lateTimer);
        state.timer = root.setTimeout(function () { measure(field); }, SETTLE_MS);
        // English-letter conversion swaps the word in quietly after the key is up.
        state.lateTimer = root.setTimeout(function () { measure(field); }, LATE_CHECK_MS);
    }

    function onFocus(event) {
        var field = fieldFor(event.target);
        if (field) stateFor(field);
    }

    function onKey(event) {
        if (!event.isTrusted) return;
        var field = fieldFor(event.target);
        if (!field) return;
        var state = stateFor(field);
        if (!state) return;
        // Rich editors run Ctrl+Z / Ctrl+Y themselves, with no undo input event,
        // and letting go of Ctrl alone is not writing either.
        if (event.ctrlKey || event.metaKey) {
            if (/^[zy]$/i.test(String(event.key || ''))) {
                state.undoAt = now();
                schedule(field);
            }
            return;
        }
        if (MODIFIER_KEYS.test(String(event.key || ''))) return;
        state.keyAt = now();
        schedule(field);
    }

    function onBeforeInput(event) {
        var field = fieldFor(event.target);
        if (!field) return;
        var state = stateFor(field);
        if (!state || !event.isTrusted) return;
        var type = String(event.inputType || '');
        if (type.indexOf('history') === 0) state.undoAt = now();
        else if (type === 'insertFromPaste' || type === 'insertFromDrop') state.pasteAt = now();
        else state.keyAt = now();
    }

    function onPaste(event) {
        if (!event.isTrusted) return;
        var field = fieldFor(event.target);
        if (!field) return;
        var state = stateFor(field);
        if (state) state.pasteAt = now();
    }

    // The Urdu Keyboard's on-screen keys write letters into its box by script.
    function onScreenKey(event) {
        if (!event.isTrusted || !event.target || typeof event.target.closest !== 'function') return;
        if (!event.target.closest('#key1')) return;
        var field = document.getElementById('write');
        if (!field || !isWritingField(field)) return;
        var state = stateFor(field);
        if (!state) return;
        state.keyAt = now();
        schedule(field);
    }

    function onInput(event) {
        var field = fieldFor(event.target);
        if (field) schedule(field);
    }

    function watchDocument(doc) {
        if (!doc || watchedDocuments.indexOf(doc) !== -1) return;
        watchedDocuments.push(doc);
        doc.addEventListener('focusin', onFocus, true);
        doc.addEventListener('keydown', onKey, true);
        doc.addEventListener('keyup', onKey, true);
        doc.addEventListener('beforeinput', onBeforeInput, true);
        doc.addEventListener('paste', onPaste, true);
        doc.addEventListener('drop', onPaste, true);
        doc.addEventListener('input', onInput, true);
    }

    // Rich editors write inside a same-origin frame.
    function watchFrames() {
        var frames = document.getElementsByTagName('iframe');
        for (var i = 0; i < frames.length; i++) {
            try {
                var doc = frames[i].contentDocument;
                if (doc && doc.body && doc.body.isContentEditable) watchDocument(doc);
            } catch (error) {}
        }
    }

    function flush() {
        var typed = totals.typed;
        var voice = totals.voice;
        var pasted = totals.pasted;
        if (!(typed + voice + pasted)) return false;
        totals = { typed: 0, voice: 0, pasted: 0 };
        var route = normalizedPath(root.location.pathname);
        var body = JSON.stringify({ events: [{
            event_id: randomId(),
            session_id: sessionId(),
            route: route,
            locale: currentLocale(),
            tool: TOOLS[route] || 'content',
            event_name: 'words_added',
            words_typed: typed,
            words_voice: voice,
            words_pasted: pasted,
            device_class: deviceClass()
        }] });
        try {
            var nav = root.navigator;
            if (nav && typeof nav.sendBeacon === 'function' && typeof root.Blob === 'function' && nav.sendBeacon(ENDPOINT, new root.Blob([body], { type: 'application/json' }))) return true;
        } catch (error) {}
        try {
            if (typeof root.fetch === 'function') root.fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: body, keepalive: true, credentials: 'same-origin' }).catch(function () {});
        } catch (error) {}
        return true;
    }

    // Spoken text lands in a rich editor frame without an input event.
    function measureFramesSoon() {
        root.setTimeout(function () {
            for (var i = 0; i < watchedDocuments.length; i++) {
                var doc = watchedDocuments[i];
                if (doc !== document && doc.body) measure(doc.body);
            }
        }, SETTLE_MS);
    }

    function measureAll() {
        // Count anything still settling before the page goes away.
        var active = document.activeElement;
        var field = active && active.tagName === 'IFRAME' ? null : fieldFor(active);
        if (field) measure(field);
        for (var i = 0; i < watchedDocuments.length; i++) {
            var doc = watchedDocuments[i];
            if (doc !== document && doc.body) measure(doc.body);
        }
    }

    function onHide() {
        measureAll();
        flush();
    }

    if (/^os\./i.test(String(root.location.hostname || ''))) return;

    watchDocument(document);
    document.addEventListener('click', onScreenKey, true);
    document.addEventListener('write-urdu:voice-text', function () { lastVoiceAt = now(); measureFramesSoon(); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') onHide(); });
    root.addEventListener('pagehide', onHide);
    watchFrames();
    var frameChecks = 0;
    var frameTimer = root.setInterval(function () {
        watchFrames();
        if (++frameChecks >= 30) root.clearInterval(frameTimer);
    }, 2000);

    root.WriteUrduWordCount = {
        countWords: countWords,
        totals: function () { return { typed: totals.typed, voice: totals.voice, pasted: totals.pasted }; },
        flush: function () { measureAll(); return flush(); }
    };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
