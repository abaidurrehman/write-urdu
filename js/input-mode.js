(function () {
    'use strict';

    var STORAGE_PREFIX = 'write-urdu:input-mode:v1:';
    var PROVIDER_REQUEST = /inputtools(\.google\.com\/request|\/request)/;
    var currentControl = null;
    // The Google control reports itself ready even when every word request
    // later fails, and it never fires SERVER_UNREACHABLE for those failures.
    // Track request outcomes directly so a failed conversion is not silent.
    var providerUnavailable = false;
    // English-letter conversion sends each word to Google's typing service.
    // Say so once per browser, when the writer first enters an English-letter
    // editor and before any word is sent. Showing it as the first word
    // converted interrupted writers at that exact moment (Dec 2026 read).
    // A word sent without a detected focus (an editor inside an iframe) still
    // shows it, as a fallback.
    var PRIVACY_NOTICE_KEY = 'write-urdu:google-typing-notice:v1';
    var providerUsed = false;
    var privacyNoticeShowing = false;

    function privacyNoticeSeen() {
        try { return window.localStorage.getItem(PRIVACY_NOTICE_KEY) === 'seen'; } catch (error) { return false; }
    }

    function rememberPrivacyNotice() {
        try { window.localStorage.setItem(PRIVACY_NOTICE_KEY, 'seen'); } catch (error) { /* private browsing */ }
    }

    function showPrivacyNotice() {
        if (privacyNoticeShowing || privacyNoticeSeen()) return;
        privacyNoticeShowing = true;
        // Recorded as soon as it is shown, so later visits start quietly even
        // if the writer never presses "Got it".
        rememberPrivacyNotice();
        rerenderAlerts();
    }

    // Phones get a one-line notice, kept until "Got it": hiding it mid-typing
    // would move the editor under the writer, and the full notice leaves too
    // little room with the keyboard open.
    function compactPrivacyNotice() {
        return Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0) < 600;
    }

    function markPrivacyNoticeSeen() {
        privacyNoticeShowing = false;
        rememberPrivacyNotice();
        rerenderAlerts();
    }

    function rerenderAlerts() {
        document.querySelectorAll('[data-input-mode-control]').forEach(function (root) {
            if (root.dataset.inputModeBound) renderAlert(root, root.dataset.inputMode || readMode(root));
        });
    }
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
            switchToDirect: 'Type Urdu directly',
            privacyNotice: 'To convert English letters, each word is sent to Google’s typing service. Type Urdu directly to keep your text on this device.',
            privacyDismiss: 'Got it',
            privacyNoticeShort: 'Each word is sent to Google to convert.'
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
            switchToDirect: 'اردو براہِ راست لکھیں',
            privacyNotice: 'انگریزی حروف کو اردو میں بدلنے کے لیے ہر لفظ گوگل کی ٹائپنگ سروس کو بھیجا جاتا ہے۔ متن صرف اسی آلے پر رکھنے کے لیے اردو براہِ راست لکھیں۔',
            privacyDismiss: 'ٹھیک ہے',
            privacyNoticeShort: 'تبدیلی کے لیے ہر لفظ گوگل کو بھیجا جاتا ہے۔'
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
        // A box whose language the page switches (a translator's source can be
        // Urdu or English) keeps its own lang, dir and keyboard settings; the
        // field adapter only converts it while it is Urdu.
        if (target.hasAttribute('data-input-mode-follow-lang')) {
            target.dataset.inputMode = mode;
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
            // An email, address or @handle is being typed: keep conversion paused
            // until the token ends (see handleProtectedKeydown).
            if (mode === 'roman' && pausedControl === control) return;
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
        action.addEventListener('click', function () {
            if (alert.dataset.inputModeAlertState === 'privacy') markPrivacyNoticeSeen();
            setMode(root, root.dataset.inputMode === 'direct' ? 'roman' : 'direct');
        });
        var dismiss = document.createElement('button');
        dismiss.type = 'button';
        dismiss.className = 'input-mode-alert-action input-mode-alert-dismiss';
        dismiss.setAttribute('data-input-mode-alert-dismiss', '');
        dismiss.hidden = true;
        dismiss.addEventListener('click', markPrivacyNoticeSeen);
        alert.appendChild(message);
        alert.appendChild(action);
        alert.appendChild(dismiss);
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
        var alertDismiss = alert.querySelector('[data-input-mode-alert-dismiss]');
        var unavailable = mode === 'roman' && providerUnavailable;
        var privacy = mode === 'roman' && !unavailable && privacyNoticeShowing;
        // "Conversion is off" only matters where conversion is the normal setting.
        // Boxes that start in direct typing (Urdu Keyboard, OCR, Text Cleaner) skip it.
        var directIsDefault = root.getAttribute('data-input-mode-default') === 'direct';
        var hidden = (mode !== 'direct' || directIsDefault) && !unavailable && !privacy;
        var compact = privacy && compactPrivacyNotice();
        var message = text(unavailable ? 'unavailableAlert' : (privacy ? (compact ? 'privacyNoticeShort' : 'privacyNotice') : 'directAlert'));
        var actionLabel = text(unavailable || privacy ? 'switchToDirect' : 'switchToRoman');
        var dismissLabel = text('privacyDismiss');
        alert.dataset.inputModeAlertState = mode === 'direct' ? 'direct' : (unavailable ? 'unavailable' : (privacy ? 'privacy' : ''));
        var resizes = alert.hidden !== hidden || (!hidden && (
            (alertMessage && alertMessage.textContent !== message) ||
            (alertAction && alertAction.textContent !== actionLabel) ||
            (alertDismiss && alertDismiss.hidden !== !privacy) ||
            (alert.hasAttribute('data-input-mode-alert-compact') !== compact)));
        if (!resizes) return;
        // Every size change to the alert happens inside the compensated step.
        // A hidden alert keeps its last copy so hiding never resizes it first.
        keepFocusedTargetInPlace(root, function () {
            alert.hidden = hidden;
            if (hidden) return;
            if (alertMessage) alertMessage.textContent = message;
            if (alertAction) alertAction.textContent = actionLabel;
            if (alertDismiss) { alertDismiss.hidden = !privacy; alertDismiss.textContent = dismissLabel; }
            if (compact) alert.setAttribute('data-input-mode-alert-compact', ''); else alert.removeAttribute('data-input-mode-alert-compact');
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
        var firstUse = available && !providerUsed;
        if (available) providerUsed = true;
        if (firstUse) {
            var root = document.querySelector('[data-input-mode-control]');
            if (root && (root.dataset.inputMode || readMode(root)) === 'roman') showPrivacyNotice();
        }
        if (providerUnavailable === unavailable && !firstUse) return;
        providerUnavailable = unavailable;
        rerenderAlerts();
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

    // Only the writers show it on focus. In Card Studio, the galleries and the
    // makers the alert sits above a preview it would push off-screen, so there
    // it keeps appearing with the first converted word.
    var NOTICE_ON_FOCUS_STORAGE = ['basic', 'rich'];

    function noticeOnFocus(target) {
        if (!target || target.nodeType !== 1 || privacyNoticeShowing) return;
        document.querySelectorAll('[data-input-mode-control]').forEach(function (root) {
            if (!root.dataset.inputModeBound || root.dataset.inputMode !== 'roman') return;
            if (NOTICE_ON_FOCUS_STORAGE.indexOf(root.getAttribute('data-input-mode-storage')) < 0) return;
            if (targets(root).indexOf(target) >= 0) showPrivacyNotice();
        });
    }

    function bindAll() {
        document.querySelectorAll('[data-input-mode-control]').forEach(bind);
        // An autofocused editor was focused before this script bound.
        noticeOnFocus(document.activeElement);
    }

    // An iframe editor receives focus in this document as the iframe element.
    document.addEventListener('focusin', function (event) {
        var target = event.target;
        // Hook an editor iframe the moment it is entered, so its typing is seen
        // even if the TinyMCE binding below has not caught up yet.
        if (target && target.tagName === 'IFRAME') { try { if (target.contentDocument) bindPunctuationRepair(target.contentDocument); } catch (error) { /* cross-origin */ } }
        noticeOnFocus(target);
    }, true);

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
    // mojibake, so typing "," ";" "?" inserts three-character garbage instead of
    // the Urdu comma, semicolon and question mark. Repair the three known
    // sequences as they appear. The same library also writes typed digits as
    // Arabic-Indic digits (U+0660-0669); the product default is Latin digits, so
    // the digit run just before the caret is converted back. Sequences are
    // written as escapes so this file stays encoding-safe.
    var PUNCTUATION_REPAIRS = [
        ['\u00C3\u02DC\u00C5\u2019', '\u060C'],
        ['\u00C3\u02DC\u00E2\u20AC\u00BA', '\u061B'],
        ['\u00C3\u02DC\u00C5\u00B8', '\u061F']
    ];
    var MOJIBAKE_MARKER = '\u00C3\u02DC';
    var ARABIC_INDIC_DIGIT = /[\u0660-\u0669]/g;
    var TRAILING_ARABIC_INDIC_DIGITS = /([\u0660-\u0669]+)([\s\u060C\u061B\u061F.,;:!?-]{0,2})$/;
    var PASTE_QUIET_MS = 2000;

    function repairPunctuation(value) {
        var result = String(value == null ? '' : value);
        if (result.indexOf(MOJIBAKE_MARKER) < 0) return result;
        PUNCTUATION_REPAIRS.forEach(function (pair) { result = result.split(pair[0]).join(pair[1]); });
        return result;
    }

    // Only the digit run directly before the caret is touched, so digits the
    // user pasted or deliberately typed elsewhere in the text are left alone.
    function normalizeTrailingDigits(head) {
        var text = String(head == null ? '' : head);
        return text.replace(TRAILING_ARABIC_INDIC_DIGITS, function (all, digits, tail) {
            return digits.replace(ARABIC_INDIC_DIGIT, function (digit) { return String(digit.charCodeAt(0) - 0x0660); }) + tail;
        });
    }

    // A full stop typed straight after an Urdu word becomes the Urdu full stop
    // (U+06D4). Only a letter counts, so "2.5" keeps its point, and addresses
    // (write-urdu.com, www., emails) keep theirs: their letters stay English.
    var URDU_FULL_STOP = String.fromCharCode(0x06D4);

    function isUrduLetter(character) {
        var code = String(character || '').charCodeAt(0);
        return (code >= 0x0621 && code <= 0x064A) || (code >= 0x066E && code <= 0x06D3) || code === 0x06D5 || (code >= 0x06FA && code <= 0x06FF);
    }

    function normalizeTrailingFullStop(head) {
        var text = String(head == null ? '' : head);
        var dot = text.length - 1;
        if (dot >= 0 && /\s/.test(text.charAt(dot))) dot -= 1;
        if (dot < 1 || text.charAt(dot) !== '.' || !isUrduLetter(text.charAt(dot - 1))) return text;
        return text.slice(0, dot) + URDU_FULL_STOP + text.slice(dot + 1);
    }

    function digitsNormalizationActive(doc) {
        if (doc && doc.__writeUrduPasteAt && Date.now() - doc.__writeUrduPasteAt < PASTE_QUIET_MS) return false;
        var root = document.querySelector('[data-input-mode-control]');
        return !(root && root.dataset.inputMode === 'direct');
    }

    function repairField(field) {
        var value = field.value;
        if (typeof value !== 'string') return;
        var digitsOn = digitsNormalizationActive(field.ownerDocument);
        var hasMojibake = value.indexOf(MOJIBAKE_MARKER) >= 0;
        if (!hasMojibake && !(digitsOn && (value.search(ARABIC_INDIC_DIGIT) >= 0 || value.indexOf('.') >= 0))) return;
        var start = null;
        var end = null;
        try { start = field.selectionStart; end = field.selectionEnd; } catch (error) { /* input types without selection */ }
        var repaired = repairPunctuation(value);
        var caret = start === null ? repaired.length : repairPunctuation(value.slice(0, start)).length;
        if (digitsOn) repaired = normalizeTrailingFullStop(normalizeTrailingDigits(repaired.slice(0, caret))) + repaired.slice(caret);
        if (repaired === value) return;
        field.value = repaired;
        if (start !== null) {
            try { field.setSelectionRange(caret, repairPunctuation(value.slice(0, end)).length); } catch (error) { /* selection is best effort */ }
        }
        field.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function editableHost(element) {
        var doc = element.ownerDocument;
        if (doc && doc.body && doc.body.isContentEditable) return doc.body;
        var host = element.closest ? element.closest('[contenteditable]') : null;
        return host && host.isContentEditable ? host : null;
    }

    function repairEditable(doc, host) {
        var selection = doc.getSelection && doc.getSelection();
        var body = host || doc.body;
        if (!body || !doc.createTreeWalker) return false;
        var digitsOn = digitsNormalizationActive(doc);
        // The text node that ends at the caret: the anchor itself, or the text
        // node just before it when the control inserted a new node.
        var caretNode = null;
        var caretOffset = 0;
        if (selection && selection.anchorNode) {
            var anchorNode = selection.anchorNode;
            if (anchorNode.nodeType === 3 && selection.anchorOffset > 0) { caretNode = anchorNode; caretOffset = selection.anchorOffset; }
            else {
                var before = anchorNode.nodeType === 3 ? anchorNode.previousSibling : anchorNode.childNodes[selection.anchorOffset - 1];
                while (before && before.nodeType === 1 && before.lastChild) before = before.lastChild;
                if (before && before.nodeType === 3) { caretNode = before; caretOffset = before.data.length; }
            }
        }
        var walker = doc.createTreeWalker(body, 4, null);
        var node;
        var changed = false;
        while ((node = walker.nextNode())) {
            var original = node.data;
            var anchored = selection && selection.anchorNode === node;
            var anchorOffset = anchored ? selection.anchorOffset : null;
            var repaired = repairPunctuation(original);
            if (digitsOn && node === caretNode) {
                var caret = repairPunctuation(original.slice(0, caretOffset)).length;
                repaired = normalizeTrailingFullStop(normalizeTrailingDigits(repaired.slice(0, caret))) + repaired.slice(caret);
            }
            if (repaired === original) continue;
            node.data = repaired;
            if (anchorOffset !== null) {
                try { selection.collapse(node, repairPunctuation(original.slice(0, anchorOffset)).length); } catch (error) { /* selection is best effort */ }
            }
            changed = true;
        }
        return changed;
    }

    function repairTarget(target) {
        var tag = target.tagName;
        if (tag === 'TEXTAREA' || tag === 'INPUT') { repairField(target); return; }
        var host = target.isContentEditable || (target.ownerDocument && target.ownerDocument.body && target.ownerDocument.body.isContentEditable) ? editableHost(target) : null;
        if (host) repairEditable(target.ownerDocument, host);
    }

    function handlePunctuationEvent(event) {
        var target = event.target;
        if (!target || target.nodeType !== 1) return;
        repairTarget(target);
        // The Google control commits a converted word shortly after the key
        // event, so repeat the check briefly instead of relying on a later key.
        [60, 250].forEach(function (delay) { window.setTimeout(function () { repairTarget(target); }, delay); });
    }

    function markPaste(event) {
        var doc = event.target && event.target.ownerDocument;
        if (doc) doc.__writeUrduPasteAt = Date.now();
    }

    // The Google control writes a converted word back with a late, silent
    // value assignment, so key-event checks can miss it. Wrap the value setter
    // of fields the user focuses and repair what the control writes, limiting
    // digit conversion to the short span that actually changed. Only
    // length-preserving changes are made here: the control tracks the caret by
    // string length, so punctuation (which shrinks) is repaired from key events.
    function repairAssignedValue(oldValue, newValue, doc) {
        var next = String(newValue == null ? '' : newValue);
        var hasDigits = next.search(ARABIC_INDIC_DIGIT) >= 0;
        if (!digitsNormalizationActive(doc) || (!hasDigits && next.indexOf('.') < 0)) return next;
        var previous = String(oldValue == null ? '' : oldValue);
        var prefix = 0;
        var limit = Math.min(previous.length, next.length);
        while (prefix < limit && previous.charCodeAt(prefix) === next.charCodeAt(prefix)) prefix += 1;
        var suffix = 0;
        while (suffix < limit - prefix && previous.charCodeAt(previous.length - 1 - suffix) === next.charCodeAt(next.length - 1 - suffix)) suffix += 1;
        var changed = next.slice(prefix, next.length - suffix);
        if (!changed || changed.length > 40) return next;
        var head = next.slice(0, prefix) + changed.replace(ARABIC_INDIC_DIGIT, function (digit) { return String(digit.charCodeAt(0) - 0x0660); });
        var tail = next.slice(next.length - suffix);
        // When the control writes "hai." back as the Urdu word followed by ".",
        // the full stop just after the converted word becomes the Urdu one.
        if (tail.charAt(0) === '.' && (tail.length === 1 || /\s/.test(tail.charAt(1))) && isUrduLetter(head.charAt(head.length - 1))) tail = URDU_FULL_STOP + tail.slice(1);
        return head + tail;
    }

    function wrapFieldValue(field) {
        if (!field || field.__writeUrduValueWrapped) return;
        var descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value');
        if (!descriptor || !descriptor.get || !descriptor.set) return;
        field.__writeUrduValueWrapped = true;
        try {
            Object.defineProperty(field, 'value', {
                configurable: true,
                enumerable: descriptor.enumerable,
                get: function () { return descriptor.get.call(this); },
                set: function (value) { descriptor.set.call(this, repairAssignedValue(descriptor.get.call(this), value, this.ownerDocument)); }
            });
        } catch (error) { field.__writeUrduValueWrapped = false; }
    }

    function watchEditableMutations(doc) {
        if (!doc || !doc.body || typeof window.MutationObserver !== 'function') return;
        var repairing = false;
        var observer = null;
        function run() {
            if (repairing) return;
            var selection = doc.getSelection && doc.getSelection();
            var anchor = selection && selection.anchorNode;
            var element = anchor && (anchor.nodeType === 1 ? anchor : anchor.parentElement);
            var host = element && editableHost(element);
            if (!host) return;
            repairing = true;
            try { repairEditable(doc, host); } finally { if (observer) observer.takeRecords(); repairing = false; }
        }
        // The control may move the caret after it mutates the text, so check
        // again once the selection has settled.
        // Digits: convert exactly the span each mutation changed (length is
        // preserved, so the caret never moves), wherever the caret is now.
        function normalizeRecordDigits(records) {
            records.forEach(function (record) {
                var nodes = [];
                if (record.type === 'characterData') nodes.push({ node: record.target, old: record.oldValue });
                else if (record.addedNodes) record.addedNodes.forEach(function (added) { if (added.nodeType === 3) nodes.push({ node: added, old: '' }); });
                nodes.forEach(function (item) {
                    var node = item.node;
                    if (!node.parentElement || !editableHost(node.parentElement)) return;
                    var next = repairAssignedValue(item.old, node.data, doc);
                    if (next === node.data) return;
                    var selection = doc.getSelection && doc.getSelection();
                    var offset = selection && selection.anchorNode === node ? selection.anchorOffset : null;
                    node.data = next;
                    if (offset !== null) { try { selection.collapse(node, offset); } catch (error) { /* best effort */ } }
                });
            });
        }
        observer = new window.MutationObserver(function (records) {
            if (repairing) return;
            repairing = true;
            try { normalizeRecordDigits(records); } finally { observer.takeRecords(); repairing = false; }
            run();
            window.setTimeout(run, 0);
            window.setTimeout(run, 60);
        });
        observer.observe(doc.body, { childList: true, characterData: true, characterDataOldValue: true, subtree: true });
    }

    // Emails, web addresses and @handles must stay as typed. The Google control
    // converts the word before "@", ":" or "." as soon as that key is pressed,
    // so pause conversion when the text before the caret starts such a token,
    // and resume after the next space, Enter or Tab has been handled.
    var pausedControl = null;
    var resumeOnKeyup = false;

    function textBeforeCaret(target) {
        if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT') {
            try { return String(target.value || '').slice(0, target.selectionStart); } catch (error) { return ''; }
        }
        var doc = target.ownerDocument;
        var selection = doc && doc.getSelection && doc.getSelection();
        if (!selection || !selection.anchorNode || selection.anchorNode.nodeType !== 3) return '';
        return selection.anchorNode.data.slice(0, selection.anchorOffset);
    }

    function startsProtectedToken(before, key) {
        var token = (String(before).match(/[^\s]*$/) || [''])[0];
        if (key === '@') return /^[A-Za-z0-9._%+-]*$/.test(token);
        if (key === ':') return /^https?$/i.test(token);
        if (key === '.') return /^www$/i.test(token);
        return false;
    }

    function resumeTransliteration() {
        var control = pausedControl;
        pausedControl = null;
        resumeOnKeyup = false;
        if (!control) return;
        var root = document.querySelector('[data-input-mode-control]');
        if (root && root.dataset.inputMode === 'direct') return;
        try { control.enableTransliteration(); } catch (error) { /* control unavailable */ }
    }

    function handleProtectedKeydown(event) {
        var target = event.target;
        if (!target || target.nodeType !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
        var key = event.key;
        if (pausedControl) {
            if (key === ' ' || key === 'Enter' || key === 'Tab') resumeOnKeyup = true;
            return;
        }
        if (key !== '@' && key !== ':' && key !== '.') return;
        var control = currentControl || window.writeUrduTransliterationControl || null;
        if (!control || typeof control.isTransliterationEnabled !== 'function' || typeof control.disableTransliteration !== 'function') return;
        var enabled = false;
        try { enabled = control.isTransliterationEnabled(); } catch (error) { enabled = false; }
        if (!enabled || !startsProtectedToken(textBeforeCaret(target), key)) return;
        try { control.disableTransliteration(); pausedControl = control; } catch (error) { pausedControl = null; }
    }

    function handleProtectedKeyup() {
        if (pausedControl && resumeOnKeyup) window.setTimeout(resumeTransliteration, 0);
    }

    function bindPunctuationRepair(doc) {
        if (!doc || doc.__writeUrduPunctuationBound) return;
        doc.__writeUrduPunctuationBound = true;
        doc.addEventListener('keydown', handleProtectedKeydown, true);
        doc.addEventListener('keyup', handleProtectedKeyup, true);
        doc.addEventListener('focusout', function () { if (pausedControl) window.setTimeout(resumeTransliteration, 0); }, true);
        doc.addEventListener('focusin', function (event) {
            // Inside an editor iframe (the Rich Editor), a tap's focus does not
            // always reach the page, so report it as the iframe itself.
            if (doc !== document) { try { noticeOnFocus(doc.defaultView && doc.defaultView.frameElement); } catch (error) { /* cross-origin */ } }
            var target = event.target;
            if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) wrapFieldValue(target);
        }, true);
        if (doc.activeElement && (doc.activeElement.tagName === 'TEXTAREA' || doc.activeElement.tagName === 'INPUT')) wrapFieldValue(doc.activeElement);
        if (doc.body) watchEditableMutations(doc);
        else if (doc.addEventListener) doc.addEventListener('DOMContentLoaded', function () { watchEditableMutations(doc); });
        ['input', 'keyup', 'change'].forEach(function (name) { doc.addEventListener(name, handlePunctuationEvent, true); });
        ['paste', 'drop'].forEach(function (name) { doc.addEventListener(name, markPaste, true); });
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

    window.WriteUrduPunctuationRepair = { repair: repairPunctuation, normalizeTrailingDigits: normalizeTrailingDigits, normalizeTrailingFullStop: normalizeTrailingFullStop, startsProtectedToken: startsProtectedToken };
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
