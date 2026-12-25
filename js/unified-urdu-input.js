(function (root, factory) {
    'use strict';
    var api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.WriteUrduUnifiedInput = api;
}(typeof window !== 'undefined' ? window : null, function (root) {
    'use strict';

    var CLOSING_PUNCTUATION = /^[,.;:!?،؛؟۔%)\]}]/;
    var OPENING_PUNCTUATION = /[(\[{]$/;
    var VOICE_COPY = {
        en: {
            method: 'Speak Urdu',
            start: 'Start voice typing',
            stop: 'Stop voice typing',
            ready: 'Ready',
            starting: 'Starting…',
            listening: 'Listening…',
            hearing: 'Listening…',
            added: 'Text added',
            stopped: 'Text added / stopped',
            permission: 'Permission blocked',
            unavailable: 'Voice unavailable',
            noSpeech: 'No speech heard',
            error: 'Voice typing could not continue',
            readyNote: 'Tap Start voice typing, then speak Urdu.',
            permissionNote: 'The microphone is blocked. Click the icon beside the address bar, open this site’s permissions and set Microphone to Allow. Then press Start voice typing again.',
            permissionAndroidNote: 'The microphone is blocked. In Chrome, tap the site controls icon beside the address bar, then Permissions, and set Microphone to Allow. Then press Start voice typing again.',
            permissionIosNote: 'The microphone is blocked. In Safari, tap the Page Menu in the address bar, then More → Website Settings → Microphone → Allow. If it’s still blocked, open Settings → Apps → Safari → Microphone. Then press Start voice typing again.',
            permissionIosAppNote: 'The microphone is blocked. Open iPhone or iPad Settings → Apps, choose this browser and turn on Microphone. Then come back and press Start voice typing again.',
            inAppNote: 'This app’s built-in browser blocks voice typing. Open this page in Chrome or Safari: tap the ⋮ or ⋯ menu and choose Open in browser. Copy your text first, because it won’t move to the other browser.',
            unavailableNote: 'Voice typing is unavailable in this browser. You can keep typing normally.',
            noSpeechNote: 'No speech was detected. Try again after Listening appears.',
            errorNote: 'Try again, or keep typing with English letters or direct Urdu.',
            offlineNote: 'You’re offline. Voice typing needs an internet connection. You can keep typing with English letters or direct Urdu.',
            serviceNote: 'Your browser couldn’t reach its speech service. Try again, or use Chrome or Safari. Some browsers, such as Brave, don’t support voice typing.',
            serviceRepeatNote: 'Voice typing isn’t working in this browser right now. Keep typing with English letters or direct Urdu, or open this page in Chrome or Safari.',
            startFailedNote: 'Voice typing didn’t start. Try again, or keep typing with English letters or direct Urdu.',
            reconnecting: 'Reconnecting…',
            reconnectingNote: 'The connection dropped. Reconnecting voice typing. Your text is kept.',
            connectionLostNote: 'Voice typing lost its connection. Your text is kept. Press Start voice typing to carry on.'
        },
        ur: {
            method: 'بول کر اردو لکھیں',
            start: 'آواز سے لکھنا شروع کریں',
            stop: 'آواز سے لکھنا روکیں',
            ready: 'تیار',
            starting: 'شروع ہو رہا ہے…',
            listening: 'سن رہا ہے…',
            hearing: 'سن رہا ہے…',
            added: 'متن شامل ہو گیا',
            stopped: 'متن شامل ہو گیا / رک گیا',
            permission: 'مائیک کی اجازت مسدود ہے',
            unavailable: 'آواز سے لکھنا دستیاب نہیں',
            noSpeech: 'کوئی آواز نہیں ملی',
            error: 'آواز سے لکھنا جاری نہیں رہ سکا',
            readyNote: 'آواز سے لکھنا شروع کریں دبائیں، پھر اردو بولیں۔',
            permissionNote: 'مائیک مسدود ہے۔ ایڈریس بار کے ساتھ موجود آئیکن سے اس سائٹ کی Permissions کھولیں اور Microphone کو Allow کریں۔ پھر دوبارہ آواز سے لکھنا شروع کریں دبائیں۔',
            permissionAndroidNote: 'مائیک مسدود ہے۔ Chrome میں ایڈریس بار کے ساتھ Site controls آئیکن دبائیں، پھر Permissions کھولیں اور Microphone کو Allow کریں۔ پھر دوبارہ آواز سے لکھنا شروع کریں دبائیں۔',
            permissionIosNote: 'مائیک مسدود ہے۔ Safari میں ایڈریس بار کا Page Menu دبائیں، پھر More → Website Settings → Microphone → Allow منتخب کریں۔ اگر پھر بھی بند ہو تو Settings → Apps → Safari → Microphone کھولیں۔ پھر دوبارہ آواز سے لکھنا شروع کریں دبائیں۔',
            permissionIosAppNote: 'مائیک مسدود ہے۔ iPhone یا iPad کی Settings → Apps میں یہ براؤزر منتخب کریں اور Microphone آن کریں۔ پھر واپس آ کر آواز سے لکھنا شروع کریں دبائیں۔',
            inAppNote: 'اس ایپ کا اندرونی براؤزر آواز سے لکھنے نہیں دیتا۔ یہ صفحہ کروم یا سفاری میں کھولیں: ⋮ یا ⋯ مینو چھوئیں اور Open in browser منتخب کریں۔ پہلے اپنا متن کاپی کر لیں، کیونکہ یہ دوسرے براؤزر میں منتقل نہیں ہوگا۔',
            unavailableNote: 'اس براؤزر میں آواز سے لکھنا دستیاب نہیں۔ آپ معمول کے مطابق لکھ سکتے ہیں۔',
            noSpeechNote: 'کوئی آواز نہیں ملی۔ سن رہا ہے ظاہر ہونے کے بعد دوبارہ بولیں۔',
            errorNote: 'دوبارہ کوشش کریں، یا انگریزی حروف یا براہِ راست اردو سے لکھتے رہیں۔',
            offlineNote: 'آپ آف لائن ہیں۔ آواز سے لکھنے کے لیے انٹرنیٹ کنکشن ضروری ہے۔ آپ انگریزی حروف یا براہِ راست اردو سے لکھتے رہ سکتے ہیں۔',
            serviceNote: 'آپ کا براؤزر آواز پہچاننے کی سروس سے رابطہ نہیں کر سکا۔ دوبارہ کوشش کریں، یا کروم یا سفاری استعمال کریں۔ کچھ براؤزر، جیسے بریو، آواز سے لکھنے کی سہولت نہیں دیتے۔',
            serviceRepeatNote: 'اس وقت اس براؤزر میں آواز سے لکھنا کام نہیں کر رہا۔ انگریزی حروف یا براہِ راست اردو سے لکھتے رہیں، یا یہ صفحہ کروم یا سفاری میں کھولیں۔',
            startFailedNote: 'آواز سے لکھنا شروع نہیں ہو سکا۔ دوبارہ کوشش کریں، یا انگریزی حروف یا براہِ راست اردو سے لکھتے رہیں۔',
            reconnecting: 'دوبارہ منسلک ہو رہا ہے…',
            reconnectingNote: 'رابطہ ٹوٹ گیا۔ آواز سے لکھنا دوبارہ منسلک ہو رہا ہے۔ آپ کا متن محفوظ ہے۔',
            connectionLostNote: 'آواز سے لکھنے کا رابطہ ٹوٹ گیا۔ آپ کا متن محفوظ ہے۔ جاری رکھنے کے لیے آواز سے لکھنا شروع کریں دبائیں۔'
        }
    };

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, Number(value) || 0));
    }

    function needsSpace(left, right) {
        if (!left || !right || /\s$/.test(left) || /^\s/.test(right)) return false;
        if (CLOSING_PUNCTUATION.test(right) || OPENING_PUNCTUATION.test(left)) return false;
        return true;
    }

    // The spoken phrase with the spaces it needs between the text before and
    // after it. Shared by plain text fields and the Rich Editor document.
    function spaceAround(before, spoken, after) {
        return (needsSpace(before, spoken) ? ' ' : '') + spoken + (needsSpace(spoken, after) ? ' ' : '');
    }

    function insertTextAtSelection(value, selectionStart, selectionEnd, insertion) {
        var current = String(value == null ? '' : value);
        var start = clamp(selectionStart, 0, current.length);
        var end = clamp(selectionEnd, start, current.length);
        var spoken = String(insertion == null ? '' : insertion).replace(/^\s+|\s+$/g, '');
        if (!spoken) return { value: current, selectionStart: start, selectionEnd: start };

        var prefix = current.slice(0, start);
        var suffix = current.slice(end);
        var committed = spaceAround(prefix, spoken, suffix);
        var caret = prefix.length + committed.length;
        return {
            value: prefix + committed + suffix,
            selectionStart: caret,
            selectionEnd: caret
        };
    }

    function eventFor(target, name) {
        var view = target && target.ownerDocument && target.ownerDocument.defaultView;
        var EventConstructor = view && view.Event || root && root.Event;
        if (EventConstructor) return new EventConstructor(name, { bubbles: true });
        return { type: name, bubbles: true };
    }

    function createTextControlAdapter(target) {
        if (!target || typeof target.value === 'undefined') throw new Error('A textarea or input target is required.');

        function selection() {
            var length = String(target.value || '').length;
            var start = typeof target.selectionStart === 'number' ? target.selectionStart : length;
            var end = typeof target.selectionEnd === 'number' ? target.selectionEnd : start;
            return { start: start, end: end };
        }

        return {
            kind: 'text-control',
            isEditable: function () { return !target.disabled && !target.readOnly; },
            getValue: function () { return String(target.value || ''); },
            getSelection: selection,
            focus: function () { if (typeof target.focus === 'function') target.focus(); },
            insertText: function (text) {
                if (!this.isEditable()) return null;
                var currentSelection = selection();
                var result = insertTextAtSelection(target.value, currentSelection.start, currentSelection.end, text);
                target.value = result.value;
                // A caret/selection set while the target is unfocused (e.g. the
                // user tapped Stop instead of the textarea) is not reliably kept
                // by the browser once focus moves elsewhere again. Focus first
                // so the next on-screen key or keystroke lands where expected.
                if (typeof target.focus === 'function') target.focus();
                if (typeof target.setSelectionRange === 'function') target.setSelectionRange(result.selectionStart, result.selectionEnd);
                if (typeof target.dispatchEvent === 'function') {
                    target.dispatchEvent(eventFor(target, 'input'));
                    target.dispatchEvent(eventFor(target, 'change'));
                }
                return result;
            }
        };
    }

    function createVoiceInputController(options) {
        options = options || {};
        var voiceApi = options.voiceApi || root && root.WriteUrduVoiceInput;
        var adapter = options.adapter;
        if (!voiceApi || typeof voiceApi.create !== 'function') throw new Error('WriteUrdu voice input core is required.');
        if (!adapter || typeof adapter.insertText !== 'function') throw new Error('A unified input target adapter is required.');

        var elements = options.elements || {};
        var listening = false;
        var stateKey = 'ready';
        var noticeKey = 'readyNote';
        var errorState = false;
        // A connection drop in the middle of working dictation reconnects once
        // by itself (production Nov-Dec 2026: 199 of 212 network errors came
        // while voice was already adding text). Only after new text, never
        // offline, and never for a browser that has not produced text.
        var RECONNECT_DELAY_MS = 1000;
        var timerHost = options.host || root;
        var sessionHadText = false;
        var heardSinceStart = false;
        var reconnectPending = false;
        var reconnectTimer = null;
        var automaticStart = false;

        function clearReconnect() {
            reconnectPending = false;
            if (reconnectTimer !== null && timerHost && typeof timerHost.clearTimeout === 'function') timerHost.clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }

        function reconnect() {
            reconnectTimer = null;
            var documentRef = options.document || (root && root.document);
            if (documentRef && documentRef.hidden) {
                // Never reopen the microphone in a tab the writer has left.
                setListening(false);
                setState('stopped', null);
                return;
            }
            automaticStart = true;
            if (controller.start()) return;
            automaticStart = false;
            setListening(false);
            errorState = true;
            setState('error', 'connectionLostNote');
        }

        function locale() {
            if (typeof options.locale === 'function') return options.locale() === 'ur' ? 'ur' : 'en';
            var documentRef = root && root.document;
            return documentRef && documentRef.documentElement && documentRef.documentElement.lang === 'ur' ? 'ur' : 'en';
        }

        function text(key) {
            return VOICE_COPY[locale()][key] || VOICE_COPY.en[key] || '';
        }

        function render() {
            if (elements.methodLabel) elements.methodLabel.textContent = text('method');
            if (elements.startButton) elements.startButton.textContent = text('start');
            if (elements.stopButton) elements.stopButton.textContent = text('stop');
            if (elements.status) elements.status.textContent = text(stateKey);
            if (elements.notice) elements.notice.textContent = noticeKey ? text(noticeKey) : '';
            if (elements.root) elements.root.setAttribute('data-voice-state', stateKey);
        }

        function setState(nextState, nextNotice) {
            stateKey = nextState;
            if (typeof nextNotice !== 'undefined') noticeKey = nextNotice;
            render();
            if (typeof options.onStateChange === 'function') options.onStateChange(nextState);
        }

        function setListening(next) {
            listening = Boolean(next);
            if (elements.startButton) elements.startButton.hidden = listening;
            if (elements.stopButton) elements.stopButton.hidden = !listening;
        }

        function browserKind() {
            var host = options.host || root;
            return voiceApi && typeof voiceApi.browserKind === 'function' ? voiceApi.browserKind(host && host.navigator) : 'desktop';
        }

        function permissionNoteKey() {
            return {
                'in-app': 'inAppNote',
                android: 'permissionAndroidNote',
                ios: 'permissionIosNote',
                'ios-app': 'permissionIosAppNote'
            }[browserKind()] || 'permissionNote';
        }

        function errorCopy(category, info) {
            info = info || {};
            if (category === 'permission-denied') return { state: 'permission', notice: permissionNoteKey() };
            if (category === 'no-speech') return { state: 'noSpeech', notice: 'noSpeechNote' };
            if (category === 'network') return { state: 'error', notice: info.offline ? 'offlineNote' : (info.repeat ? 'serviceRepeatNote' : 'serviceNote') };
            if (category === 'start-failed') return { state: 'error', notice: 'startFailedNote' };
            return { state: 'error', notice: 'errorNote' };
        }

        var controller = voiceApi.create({
            host: options.host,
            document: options.document,
            Recognition: options.Recognition,
            lang: options.lang || 'ur-PK',
            interimResults: true,
            continuous: true,
            onState: function (state) {
                if (state === 'starting') setState('starting', 'readyNote');
                if (state === 'listening') setState('listening', null);
                if (state === 'hearing-speech') setState('hearing', null);
            },
            onStart: function () {
                var automatic = automaticStart;
                automaticStart = false;
                errorState = false;
                setListening(true);
                setState('listening', null);
                if (!automatic && typeof options.onStart === 'function') options.onStart();
            },
            onInterim: function (value) {
                if (elements.interim) elements.interim.textContent = value || (listening ? text('listening') : '');
            },
            onFinal: function (value) {
                sessionHadText = true;
                heardSinceStart = true;
                adapter.insertText(value);
                if (elements.interim) elements.interim.textContent = '';
                setState('added', null);
                if (typeof options.onFinal === 'function') options.onFinal();
            },
            onError: function (category, info) {
                if (category === 'aborted') return;
                var offline = Boolean(info && info.offline);
                if (category === 'network' && heardSinceStart && !offline) {
                    heardSinceStart = false;
                    reconnectPending = true;
                    setState('reconnecting', 'reconnectingNote');
                    if (typeof options.onError === 'function') options.onError(category);
                    return;
                }
                automaticStart = false;
                errorState = true;
                var copy = errorCopy(category, info);
                if (category === 'network' && sessionHadText && !offline) copy = { state: 'error', notice: 'connectionLostNote' };
                setState(copy.state, copy.notice);
                if (typeof options.onError === 'function') options.onError(category);
            },
            onEnd: function () {
                if (elements.interim) elements.interim.textContent = '';
                if (reconnectPending) {
                    reconnectPending = false;
                    reconnectTimer = timerHost && typeof timerHost.setTimeout === 'function' ? timerHost.setTimeout(reconnect, RECONNECT_DELAY_MS) : null;
                    if (reconnectTimer !== null) return;
                    errorState = true;
                    setState('error', 'connectionLostNote');
                }
                setListening(false);
                if (!errorState) setState('stopped', null);
                if (typeof options.onEnd === 'function') options.onEnd();
            }
        });

        var supported = controller.isSupported();
        if (elements.startButton) elements.startButton.disabled = !supported;
        if (elements.methodButton) {
            // Not the disabled attribute: a disabled button ignores taps and
            // phones show no tooltip, so the writer would never learn why
            // voice is off. The surface opens the panel with the reason instead.
            elements.methodButton.setAttribute('aria-disabled', supported ? 'false' : 'true');
        }
        setListening(false);
        // Nothing to start: the panel shows only why voice is unavailable.
        if (!supported && elements.startButton) elements.startButton.hidden = true;
        var unavailableNoteKey = browserKind() === 'in-app' ? 'inAppNote' : 'unavailableNote';
        if (!supported && elements.methodButton) elements.methodButton.setAttribute('title', text(unavailableNoteKey));
        setState(supported ? 'ready' : 'unavailable', supported ? 'readyNote' : unavailableNoteKey);

        function start() {
            if (!supported || listening) return false;
            clearReconnect();
            sessionHadText = false;
            heardSinceStart = false;
            errorState = false;
            noticeKey = null;
            return controller.start();
        }

        function stop() {
            if (reconnectTimer !== null) {
                clearReconnect();
                setListening(false);
                setState('stopped', null);
                return true;
            }
            if (!listening) return false;
            reconnectPending = false;
            return controller.stop();
        }

        function startClick() { start(); }
        function stopClick() { stop(); }
        if (elements.startButton) elements.startButton.addEventListener('click', startClick);
        if (elements.stopButton) elements.stopButton.addEventListener('click', stopClick);

        return {
            isSupported: function () { return supported; },
            isListening: function () { return listening; },
            getState: function () { return stateKey; },
            start: start,
            stop: stop,
            abort: function () { return controller.abort(); },
            refreshLocale: render,
            destroy: function () {
                if (elements.startButton) elements.startButton.removeEventListener('click', startClick);
                if (elements.stopButton) elements.stopButton.removeEventListener('click', stopClick);
                clearReconnect();
                controller.destroy();
            }
        };
    }

    return {
        insertTextAtSelection: insertTextAtSelection,
        spaceAround: spaceAround,
        createTextControlAdapter: createTextControlAdapter,
        createVoiceInputController: createVoiceInputController,
        VOICE_COPY: VOICE_COPY
    };
}));
