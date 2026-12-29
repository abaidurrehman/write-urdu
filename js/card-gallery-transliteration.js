(function (root) {
    'use strict';

    function targetIds() {
        return ['cardGalleryText', 'urduCardsOwnText', 'urdu-cards-personalizer-text'].filter(function (id) {
            return Boolean(root.document.getElementById(id));
        });
    }

    var TARGET_IDS = ['cardGalleryText', 'urduCardsOwnText', 'urdu-cards-personalizer-text'];
    var lastSeen = new WeakMap();
    var settleTimers = new WeakMap();

    function isTarget(element) {
        return Boolean(element && element.id && TARGET_IDS.indexOf(element.id) !== -1);
    }

    // Google's control swaps the typed word a moment after the key is released
    // and fires no event, so previews would keep the English letters. Re-read the
    // field shortly after each key and announce the change as a normal `input`.
    function syncSilentConversions() {
        function check(field) {
            if (field.value !== lastSeen.get(field)) field.dispatchEvent(new Event('input', { bubbles: true }));
        }
        root.document.addEventListener('input', function (event) {
            if (isTarget(event.target)) lastSeen.set(event.target, event.target.value);
        }, true);
        root.document.addEventListener('keyup', function (event) {
            var field = event.target;
            if (!isTarget(field)) return;
            var timers = settleTimers.get(field) || [];
            timers.forEach(clearTimeout);
            settleTimers.set(field, [350, 900].map(function (delay) {
                return root.setTimeout(function () { check(field); }, delay);
            }));
        }, true);
    }

    // Greeting and name corrections (جمعہ مبارک, علی…) and phone-keyboard word
    // conversion come from the shared batch module; cards start here, so they
    // must read the same as in the Basic Writer.
    function watchForCorrections(fields) {
        var batch = root.WriteUrduBatchTransliteration;
        if (!batch || typeof batch.watchField !== 'function') return;
        fields.forEach(function (field) {
            batch.watchField(field, function () { return field.dataset.inputMode !== 'direct'; });
        });
    }

    var control = null;
    var attachedFields = new WeakSet();

    // Fields can appear after the control exists (the Make it mine dialog is
    // built on click, and rebuilt each time it opens), so attaching is
    // separate from creating the control and safe to repeat.
    function attach() {
        if (!control) return;
        var fields = targetIds().map(function (id) { return root.document.getElementById(id); })
            .filter(function (field) { return !attachedFields.has(field); });
        if (!fields.length) return;
        try { control.makeTransliteratable(fields.map(function (field) { return field.id; })); } catch (error) { return; }
        fields.forEach(function (field) { attachedFields.add(field); });
        watchForCorrections(fields);
    }

    function ready() {
        if (control) { attach(); return; }
        try {
            var google = root.google;
            control = new google.elements.transliteration.TransliterationControl({
                sourceLanguage: google.elements.transliteration.LanguageCode.ENGLISH,
                destinationLanguage: [google.elements.transliteration.LanguageCode.URDU],
                shortcutKey: 'ctrl+g',
                transliterationEnabled: true
            });
        } catch (error) { return; /* Google transliteration unavailable; direct Urdu input still works. */ }
        syncSilentConversions();
        attach();
        root.writeUrduTransliterationControl = control;
        root.document.dispatchEvent(new CustomEvent('write-urdu:transliteration-ready', { detail: { control: control } }));
    }

    function init() {
        var google = root.google;
        if (!google || typeof google.load !== 'function' || typeof google.setOnLoadCallback !== 'function') return;
        try {
            // /urdu-cards loads this file on demand, after the page has loaded.
            // Then setOnLoadCallback never fires and only a load callback runs;
            // ready() is safe to reach both ways.
            var options = { packages: 'transliteration' };
            if (root.document.readyState === 'complete') options.callback = ready;
            google.load('elements', '1', options);
            google.setOnLoadCallback(ready);
        } catch (error) { /* optional enhancement */ }
    }

    root.WriteUrduCardGalleryTransliteration = { attach: attach };

    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', init);
    else init();
}(window));