(function (root) {
    'use strict';

    // Mounts the shared English letters → Urdu engine (input-mode.js + the
    // Google control) on the fields named by each page switch's
    // data-input-mode-targets. For simple tools with one Urdu text box (Text to
    // Speech, Writing Templates); the page's own script keeps owning the text.
    var document = root.document;
    var counter = 0;
    var control = null;
    var lastSeen = new WeakMap();

    function fields() {
        var found = [];
        document.querySelectorAll('[data-input-mode-control]').forEach(function (switcher) {
            (switcher.getAttribute('data-input-mode-targets') || '').split(',').forEach(function (selector) {
                selector = selector.trim();
                if (!selector) return;
                try {
                    document.querySelectorAll(selector).forEach(function (field) { if (found.indexOf(field) < 0) found.push(field); });
                } catch (error) { /* invalid optional selector */ }
            });
        });
        return found;
    }

    // Google's control swaps the typed word a moment after the key is released
    // and fires no event; announce the change as a normal `input` so the
    // page's own counters and state see the Urdu word.
    function syncSilentConversions(field) {
        var timers = [];
        lastSeen.set(field, field.value);
        field.addEventListener('input', function () { lastSeen.set(field, field.value); });
        field.addEventListener('keyup', function () {
            timers.forEach(function (timer) { root.clearTimeout(timer); });
            timers = [350, 900].map(function (delay) {
                return root.setTimeout(function () {
                    if (field.value !== lastSeen.get(field)) field.dispatchEvent(new Event('input', { bubbles: true }));
                }, delay);
            });
        });
    }

    function isUrdu(field) {
        return /^ur(-|$)/i.test(field.getAttribute('lang') || '');
    }

    // Google's control is page-wide. On pages where a box can switch between
    // Urdu and English (data-input-mode-follow-lang), convert only while the
    // focused box is Urdu and the switch is on English letters → Urdu.
    function followLanguage(field) {
        // Google's control marks every registered box right-to-left; an
        // English box must stay left-to-right.
        function keepEnglishLeftToRight() {
            if (!isUrdu(field) && field.getAttribute('dir') !== 'ltr') field.setAttribute('dir', 'ltr');
        }
        keepEnglishLeftToRight();
        if (root.MutationObserver) new root.MutationObserver(keepEnglishLeftToRight).observe(field, { attributes: true, attributeFilter: ['dir', 'lang'] });
        field.addEventListener('focus', function () {
            if (!control) return;
            var on = field.dataset.inputMode !== 'direct' && isUrdu(field);
            try {
                if (on) control.enableTransliteration(); else control.disableTransliteration();
            } catch (error) { /* direct typing keeps working */ }
        });
    }

    function register() {
        if (!control) return;
        var ids = [];
        fields().forEach(function (field) {
            if (field.dataset.urduFieldInput === 'true') return;
            if (!field.id) field.id = 'urduFieldInput' + (counter += 1);
            field.dataset.urduFieldInput = 'true';
            syncSilentConversions(field);
            if (field.hasAttribute('data-input-mode-follow-lang')) followLanguage(field);
            ids.push(field.id);
        });
        if (ids.length) {
            try { control.makeTransliteratable(ids); } catch (error) { /* direct Urdu keeps working */ }
        }
        if (root.WriteUrduInputMode && root.WriteUrduInputMode.refresh) root.WriteUrduInputMode.refresh();
    }

    function ready() {
        if (control) { register(); return; }
        try {
            var t = root.google.elements.transliteration;
            control = new t.TransliterationControl({
                sourceLanguage: t.LanguageCode.ENGLISH,
                destinationLanguage: [t.LanguageCode.URDU],
                shortcutKey: 'ctrl+g',
                transliterationEnabled: true
            });
        } catch (error) { return; /* optional enhancement */ }
        root.writeUrduTransliterationControl = control;
        register();
        document.dispatchEvent(new CustomEvent('write-urdu:transliteration-ready', { detail: { control: control } }));
    }

    function init() {
        var google = root.google;
        if (!google || typeof google.load !== 'function' || typeof google.setOnLoadCallback !== 'function') return;
        try {
            // After the page has loaded, setOnLoadCallback never fires and only
            // a load callback runs; ready() is safe to reach both ways.
            var options = { packages: 'transliteration' };
            if (document.readyState === 'complete') options.callback = ready;
            google.load('elements', '1', options);
            google.setOnLoadCallback(ready);
        } catch (error) { /* optional enhancement */ }
    }

    root.WriteUrduFieldInput = { register: register };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
}(window));
