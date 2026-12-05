(function () {
    'use strict';

    var STORAGE_PREFIX = 'write-urdu:input-mode:v1:';
    var PROVIDER_REQUEST = /inputtools(\.google\.com\/request|\/request)/;
    var currentControl = null;
    // The Google control reports itself ready even when every word request
    // later fails, and it never fires SERVER_UNREACHABLE for those failures.
    // Track request outcomes directly so a failed conversion is not silent.
    var providerUnavailable = false;
    var copy = {
        en: {
            title: 'Input mode',
            roman: 'English letters → Urdu',
            direct: 'Type Urdu directly',
            romanNote: 'Example: mera khayal hai → میرا خیال ہے. Type Urdu words using English letters and press Space after each word.',
            directNote: 'Conversion is off in this mode. Type or paste Urdu or English directly; existing text is kept unchanged.',
            directAlert: 'English-letter conversion is off. Switch back to English letters → Urdu to convert as you type.',
            switchToRoman: 'Turn conversion on',
            unavailableAlert: 'Urdu conversion is not responding, so words are staying in English letters. Your next word will try again.',
            switchToDirect: 'Type Urdu directly'
        },
        ur: {
            title: 'تحریر کا طریقہ',
            roman: 'انگریزی حروف → اردو',
            direct: 'اردو یا انگریزی براہِ راست لکھیں',
            romanNote: 'مثال: mera khayal hai → میرا خیال ہے۔ اردو الفاظ انگریزی حروف میں لکھیں اور ہر لفظ کے بعد Space دبائیں۔',
            directNote: 'اس طریقے میں تبدیلی بند ہے۔ اردو یا انگریزی براہِ راست لکھیں یا پیسٹ کریں؛ موجودہ متن تبدیل نہیں ہوگا۔',
            directAlert: 'انگریزی حروف سے اردو میں تبدیلی بند ہے۔ لکھتے وقت تبدیلی کے لیے انگریزی حروف → اردو منتخب کریں۔',
            switchToRoman: 'تبدیلی آن کریں',
            unavailableAlert: 'اردو میں تبدیلی جواب نہیں دے رہی، اس لیے الفاظ انگریزی حروف میں ہی رہ رہے ہیں۔ اگلا لفظ لکھنے پر دوبارہ کوشش ہوگی۔',
            switchToDirect: 'اردو براہِ راست لکھیں'
        }
    };

    function locale() {
        return window.WriteUrduLocale && typeof window.WriteUrduLocale.get === 'function' && window.WriteUrduLocale.get() === 'ur' ? 'ur' : 'en';
    }

    function text(key) {
        return copy[locale()][key];
    }

    function storageKey(root) {
        return STORAGE_PREFIX + (root.getAttribute('data-input-mode-storage') || 'default');
    }

    function readMode(root) {
        var stored = null;
        try { stored = window.localStorage.getItem(storageKey(root)); } catch (error) { /* private browsing */ }
        return stored === 'direct' || stored === 'roman' ? stored : (root.getAttribute('data-input-mode-default') === 'direct' ? 'direct' : 'roman');
    }

    function targets(root) {
        var selectors = (root.getAttribute('data-input-mode-targets') || '').split(',').map(function (value) { return value.trim(); }).filter(Boolean);
        var result = [];
        selectors.forEach(function (selector) {
            try { document.querySelectorAll(selector).forEach(function (element) { if (result.indexOf(element) < 0) result.push(element); }); } catch (error) { /* invalid optional selector */ }
        });
        return result;
    }

    function setFrameDirection(frame, mode) {
        if (!frame || !frame.contentDocument) return;
        var documentElement = frame.contentDocument.documentElement;
        var body = frame.contentDocument.body;
        if (documentElement) documentElement.dir = mode === 'roman' ? 'rtl' : 'auto';
        if (body) body.dir = mode === 'roman' ? 'rtl' : 'auto';
    }

    function syncTarget(target, mode) {
        if (target.tagName === 'IFRAME') {
            setFrameDirection(target, mode);
            if (!target.dataset.inputModeBound) {
                target.addEventListener('load', function () { setFrameDirection(target, mode); });
                target.dataset.inputModeBound = 'true';
            }
            return;
        }
        target.setAttribute('dir', mode === 'roman' ? 'rtl' : 'auto');
        // The editor remains Urdu-first in both modes; `dir="auto"` lets
        // English sentences naturally flow left-to-right when direct input is
        // selected without changing the document's language semantics.
        target.setAttribute('lang', 'ur');
        target.dataset.inputMode = mode;
        // Phone keyboards must not auto-correct or capitalise English-letter
        // Urdu before it is converted; direct typing keeps the defaults.
        if (mode === 'roman') {
            target.setAttribute('autocorrect', 'off');
            target.setAttribute('autocapitalize', 'off');
            target.setAttribute('spellcheck', 'false');
        } else {
            target.removeAttribute('autocorrect');
            target.removeAttribute('autocapitalize');
            target.removeAttribute('spellcheck');
        }
        if (mode === 'roman') {
            target.setAttribute('data-input-mode-placeholder', target.getAttribute('placeholder') || '');
            if (target.id === 'transliterateTextarea' || target.id === 'cardText' || target.id === 'cardCanvasEditor') target.setAttribute('placeholder', locale() === 'ur' ? 'اردو الفاظ انگریزی حروف میں لکھیں…' : 'Type Urdu using English letters…');
        } else if (target.id === 'transliterateTextarea' || target.id === 'cardText' || target.id === 'cardCanvasEditor') {
            target.setAttribute('placeholder', locale() === 'ur' ? 'اردو یا انگریزی براہِ راست لکھیں…' : 'Type Urdu or English directly…');
        }
    }

    function setTransliteration(mode) {
        var control = currentControl || window.writeUrduTransliterationControl;
        if (!control) return;
        try {
            if (mode === 'roman' && typeof control.enableTransliteration === 'function') control.enableTransliteration();
            if (mode === 'direct' && typeof control.disableTransliteration === 'function') control.disableTransliteration();
        } catch (error) { /* The optional Google control may be unavailable or still loading. */ }
    }

    function ensureModeAlert(root) {
        var alert = root.querySelector('[data-input-mode-alert]');
        if (alert) return alert;
        alert = document.createElement('div');
        alert.className = 'input-mode-alert';
        alert.setAttribute('data-input-mode-alert', '');
        alert.setAttribute('role', 'status');
        alert.setAttribute('aria-live', 'polite');
        var message = document.createElement('span');
        message.setAttribute('data-input-mode-alert-message', '');
        var action = document.createElement('button');
        action.type = 'button';
        action.className = 'input-mode-alert-action';
        action.setAttribute('data-input-mode-alert-action', '');
        action.addEventListener('click', function () { setMode(root, root.dataset.inputMode === 'direct' ? 'roman' : 'direct'); });
        alert.appendChild(message);
        alert.appendChild(action);
        root.appendChild(alert);
        return alert;
    }

    function render(root, mode) {
        root.dataset.inputMode = mode;
        root.querySelectorAll('[data-input-mode-option]').forEach(function (button) {
            var active = button.getAttribute('data-input-mode-option') === mode;
            button.setAttribute('aria-pressed', String(active));
            button.classList.toggle('is-active', active);
        });
        var title = root.querySelector('[data-input-mode-title]');
        var note = root.querySelector('[data-input-mode-note]');
        var roman = root.querySelector('[data-input-mode-option="roman"]');
        var direct = root.querySelector('[data-input-mode-option="direct"]');
        if (title) title.textContent = text('title');
        if (roman) roman.textContent = text('roman');
        if (direct) direct.textContent = text('direct');
        if (note) note.textContent = mode === 'roman' ? text('romanNote') : text('directNote');
        renderAlert(root, mode);
        targets(root).forEach(function (target) { syncTarget(target, mode); });
        setTransliteration(mode);
    }

    function renderAlert(root, mode) {
        var alert = ensureModeAlert(root);
        var alertMessage = alert.querySelector('[data-input-mode-alert-message]');
        var alertAction = alert.querySelector('[data-input-mode-alert-action]');
        var unavailable = mode === 'roman' && providerUnavailable;
        var hidden = mode !== 'direct' && !unavailable;
        var message = text(unavailable ? 'unavailableAlert' : 'directAlert');
        var actionLabel = text(unavailable ? 'switchToDirect' : 'switchToRoman');
        alert.dataset.inputModeAlertState = mode === 'direct' ? 'direct' : (unavailable ? 'unavailable' : '');
        var resizes = alert.hidden !== hidden || (!hidden && (
            (alertMessage && alertMessage.textContent !== message) ||
            (alertAction && alertAction.textContent !== actionLabel)));
        if (!resizes) return;
        // Every size change to the alert happens inside the compensated step.
        // A hidden alert keeps its last copy so hiding never resizes it first.
        keepFocusedTargetInPlace(root, function () {
            alert.hidden = hidden;
            if (hidden) return;
            if (alertMessage) alertMessage.textContent = message;
            if (alertAction) alertAction.textContent = actionLabel;
        });
    }

    // The alert sits above the editor. When it appears or disappears while the
    // writer is typing, hold the editor at the same on-screen position instead
    // of pushing it down mid-word.
    function keepFocusedTargetInPlace(root, change) {
        var active = document.activeElement;
        var focused = targets(root).filter(function (target) { return target === active; })[0];
        var before = focused ? focused.getBoundingClientRect().top : 0;
        change();
        if (!focused) return;
        function restore() {
            var delta = focused.getBoundingClientRect().top - before;
            // `instant` overrides the homepage's `scroll-behavior: smooth`, which
            // would otherwise animate and be cut short by caret scrolling.
            if (Math.abs(delta) >= 1) window.scrollBy({ top: delta, left: 0, behavior: 'instant' });
        }
        restore();
        // Browser scroll anchoring can apply its own adjustment after ours;
        // correct once more on the next frame against the original position.
        if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(restore);
    }

    function setProviderAvailability(available) {
        var unavailable = !available;
        if (providerUnavailable === unavailable) return;
        providerUnavailable = unavailable;
        document.querySelectorAll('[data-input-mode-control]').forEach(function (root) {
            if (root.dataset.inputModeBound) renderAlert(root, root.dataset.inputMode || readMode(root));
        });
    }

    function watchProviderRequests() {
        // Word requests are JSONP scripts appended to <head>; the library
        // removes them in its callback, so listen on each script directly.
        if (document.head && typeof MutationObserver === 'function') {
            new MutationObserver(function (mutations) {
                mutations.forEach(function (mutation) {
                    Array.prototype.forEach.call(mutation.addedNodes, function (node) {
                        if (!node || node.tagName !== 'SCRIPT' || !PROVIDER_REQUEST.test(node.src || '')) return;
                        node.addEventListener('load', function () { setProviderAvailability(true); });
                        node.addEventListener('error', function () { setProviderAvailability(false); });
                    });
                });
            }).observe(document.head, { childList: true });
        }
        document.addEventListener('write-urdu:transliteration-status', function (event) {
            if (event.detail && typeof event.detail.available === 'boolean') setProviderAvailability(event.detail.available);
        });
    }

    function persist(root, mode) {
        try { window.localStorage.setItem(storageKey(root), mode); } catch (error) { /* private browsing */ }
    }

    function setMode(root, mode) {
        if (mode !== 'direct' && mode !== 'roman') return;
        persist(root, mode);
        render(root, mode);
        root.dispatchEvent(new CustomEvent('write-urdu:input-mode-change', { bubbles: true, detail: { mode: mode } }));
    }

    function bindShortcut(root) {
        targets(root).forEach(function (target) {
            if (target.dataset.inputModeShortcutBound || target.tagName === 'IFRAME') return;
            target.addEventListener('keydown', function (event) {
                if (!(event.ctrlKey || event.metaKey) || String(event.key).toLowerCase() !== 'g') return;
                event.preventDefault();
                event.stopPropagation();
                setMode(root, root.dataset.inputMode === 'roman' ? 'direct' : 'roman');
            }, true);
            target.dataset.inputModeShortcutBound = 'true';
        });
    }

    function bind(root) {
        if (!root.dataset.inputModeBound) {
            root.dataset.inputModeBound = 'true';
            root.querySelectorAll('[data-input-mode-option]').forEach(function (button) {
                button.addEventListener('click', function () { setMode(root, button.getAttribute('data-input-mode-option')); });
            });
            bindShortcut(root);
        }
        render(root, root.dataset.inputMode || readMode(root));
    }

    function bindAll() { document.querySelectorAll('[data-input-mode-control]').forEach(bind); }

    function loadWriteMonetization() {
        var path = window.WriteUrduLocaleRoute ? window.WriteUrduLocaleRoute.productPath(window.location && window.location.pathname || '/') : String(window.location && window.location.pathname || '/').replace(/\.html$/, '').replace(/\/$/, '') || '/';
        if (path === '/index') path = '/';
        if (['/', '/urdu-editor'].indexOf(path) < 0 || document.querySelector('script[src="/js/write-monetization.js"],script[src="js/write-monetization.js"]')) return;
        var script = document.createElement('script');
        script.src = '/js/write-monetization.js';
        script.defer = true;
        document.head.appendChild(script);
    }

    // The vendored Google transliteration library (google_jsapi.js, which must
    // not be edited) ships its Arabic-script punctuation table as double
    // mojibake, so typing "," ";" "?" inserts "Ã˜Å’" / "Ã˜â€º" / "Ã˜Å¸" instead of
    // the Urdu comma, semicolon and question mark. Repair the three known
    // sequences as they appear. Sequences are written as escapes so this file
    // stays encoding-safe.
    var PUNCTUATION_REPAIRS = [
        ['Ã˜Å’', '،'],
        ['Ã˜â€º', '؛'],
        ['Ã˜Å¸', '؟']
    ];

    function repairPunctuation(value) {
        var result = String(value == null ? '' : value);
        if (result.indexOf('Ã˜') < 0) return result;
        PUNCTUATION_REPAIRS.forEach(function (pair) { result = result.split(pair[0]).join(pair[1]); });
        return result;
    }

    function repairField(field) {
        var value = field.value;
        if (typeof value !== 'string' || value.indexOf('Ã˜') < 0) return;
        var repaired = repairPunctuation(value);
        if (repaired === value) return;
        var start = null;
        var end = null;
        try { start = field.selectionStart; end = field.selectionEnd; } catch (error) { /* input types without selection */ }
        field.value = repaired;
        if (start !== null) {
            try { field.setSelectionRange(repairPunctuation(value.slice(0, start)).length, repairPunctuation(value.slice(0, end)).length); } catch (error) { /* selection is best effort */ }
        }
        field.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function repairEditable(doc) {
        var selection = doc.getSelection && doc.getSelection();
        var body = doc.body;
        if (!body || !doc.createTreeWalker) return;
        var walker = doc.createTreeWalker(body, 4, null);
        var node;
        var changed = false;
        while ((node = walker.nextNode())) {
            if (node.data.indexOf('Ã˜') < 0) continue;
            var repaired = repairPunctuation(node.data);
            if (repaired === node.data) continue;
            var anchorOffset = selection && selection.anchorNode === node ? selection.anchorOffset : null;
            var original = node.data;
            node.data = repaired;
            if (anchorOffset !== null) {
                try { selection.collapse(node, repairPunctuation(original.slice(0, anchorOffset)).length); } catch (error) { /* selection is best effort */ }
            }
            changed = true;
        }
        return changed;
    }

    function handlePunctuationEvent(event) {
        var target = event.target;
        if (!target || target.nodeType !== 1) return;
        var tag = target.tagName;
        if (tag === 'TEXTAREA' || tag === 'INPUT') { repairField(target); return; }
        var doc = target.ownerDocument;
        if (target.isContentEditable || (doc && doc.body && doc.body.isContentEditable)) repairEditable(doc);
    }

    function bindPunctuationRepair(doc) {
        if (!doc || doc.__writeUrduPunctuationBound) return;
        doc.__writeUrduPunctuationBound = true;
        ['input', 'keyup', 'change'].forEach(function (name) { doc.addEventListener(name, handlePunctuationEvent, true); });
    }

    function bindPunctuationRepairToEditors() {
        if (!window.tinymce) return false;
        function attach(editor) {
            function hook() { try { bindPunctuationRepair(editor.getDoc()); } catch (error) { /* editor not ready */ } }
            if (editor.initialized) hook();
            editor.on('init', hook);
        }
        (window.tinymce.editors || []).forEach(attach);
        if (typeof window.tinymce.on === 'function') window.tinymce.on('AddEditor', function (event) { attach(event.editor); });
        return true;
    }

    window.WriteUrduPunctuationRepair = { repair: repairPunctuation };
    bindPunctuationRepair(document);
    if (!bindPunctuationRepairToEditors()) {
        var editorWaits = 0;
        var editorTimer = window.setInterval(function () {
            editorWaits += 1;
            if (bindPunctuationRepairToEditors() || editorWaits > 40) window.clearInterval(editorTimer);
        }, 500);
    }

    window.WriteUrduInputMode = {
        get: function (root) { return root ? root.dataset.inputMode || readMode(root) : null; },
        set: function (mode, root) {
            root = root || document.querySelector('[data-input-mode-control]');
            if (root) setMode(root, mode);
        },
        refresh: bindAll
    };

    watchProviderRequests();
    loadWriteMonetization();
    document.addEventListener('write-urdu:transliteration-ready', function (event) {
        currentControl = event.detail && event.detail.control || window.writeUrduTransliterationControl || null;
        bindAll();
        document.querySelectorAll('[data-input-mode-control]').forEach(function (root) { render(root, root.dataset.inputMode || readMode(root)); bindShortcut(root); });
    });
    document.addEventListener('write-urdu:locale-change', bindAll);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindAll);
    else bindAll();
}());
