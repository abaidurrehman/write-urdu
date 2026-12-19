(function () {
    'use strict';

    var root = document.querySelector('[data-urdu-voice-typing]');
    if (!root || !window.WriteUrduVoiceInput || !window.WriteUrduUnifiedInput) return;

    var startButton = root.querySelector('[data-voice-start]');
    var stopButton = root.querySelector('[data-voice-stop]');
    var clearButton = root.querySelector('[data-voice-clear]');
    var copyButton = root.querySelector('[data-voice-copy]');
    var whatsappButton = root.querySelector('[data-voice-whatsapp]');
    var cleanButton = root.querySelector('[data-voice-clean]');
    var editorButton = root.querySelector('[data-voice-editor]');
    var transcript = root.querySelector('#voiceTranscript');
    var interim = root.querySelector('[data-voice-interim]');
    var statusPill = root.querySelector('[data-voice-status-pill]');
    var notice = root.querySelector('[data-voice-notice]');
    var supportNote = root.querySelector('[data-voice-support-note]');
    var transcriptTarget = window.WriteUrduUnifiedInput.createTextControlAdapter(transcript);
    var exportButtons = [];

    var listening = false;
    var startedAt = 0;
    var currentStateKey = 'checking-support';
    var currentNoticeKey = null;
    var finalCommittedSinceStart = false;
    // A connection drop in the middle of working dictation reconnects once by
    // itself, as in the writers (#328): only after new text, never offline,
    // never after Stop and never in a hidden tab.
    var RECONNECT_DELAY_MS = 1000;
    var sessionHadText = false;
    var heardSinceStart = false;
    var reconnectPending = false;
    var reconnectTimer = null;
    var automaticStart = false;

    // Voice starts, text and errors, as the writers record them. No speech,
    // transcript or audio is sent.
    var VOICE_EVENTS = { started: 'voice_started', final: 'voice_final', error: 'voice_error' };
    var ERROR_CATEGORIES = ['permission-denied', 'audio-capture', 'no-speech', 'network', 'language-not-supported', 'unknown'];
    function voiceTelemetry(kind, category) {
        var telemetry = window.WriteUrduTelemetry;
        var eventName = VOICE_EVENTS[kind];
        if (!telemetry || !eventName) return;
        var detail = { input_mode: 'voice' };
        if (kind === 'error') {
            if (ERROR_CATEGORIES.indexOf(category) === -1) return;
            detail.error_category = category;
        }
        if (typeof telemetry.trackInteraction === 'function') telemetry.trackInteraction(eventName, detail);
        else if (typeof telemetry.trackOutcome === 'function') telemetry.trackOutcome(eventName, detail);
    }

    var STR = {
        'start-voice-typing': { en: 'Start voice typing', ur: 'آواز سے ٹائپنگ شروع کریں' },
        'voice-typing-unavailable': { en: 'Voice typing unavailable', ur: 'آواز سے ٹائپنگ دستیاب نہیں' },
        'checking-support': { en: 'Checking support', ur: 'معاونت جانچی جا رہی ہے' },
        ready: { en: 'Ready', ur: 'تیار' },
        listening: { en: 'Listening', ur: 'سن رہا ہے' },
        'hearing-speech': { en: 'Hearing speech', ur: 'آواز سنائی دے رہی ہے' },
        'text-ready': { en: 'Text ready', ur: 'متن تیار ہے' },
        'permission-blocked': { en: 'Permission blocked', ur: 'اجازت مسدود' },
        'no-speech-detected': { en: 'No speech detected', ur: 'کوئی آواز نہیں ملی' },
        'voice-typing-error': { en: 'Voice typing error', ur: 'آواز سے ٹائپنگ میں خرابی' },
        'could-not-start': { en: 'Could not start', ur: 'شروع نہیں ہو سکا' },
        reconnecting: { en: 'Reconnecting', ur: 'دوبارہ منسلک ہو رہا ہے' },
        'network-reconnecting': { en: 'The connection dropped. Reconnecting voice typing. Your text is kept.', ur: 'رابطہ ٹوٹ گیا۔ آواز سے ٹائپنگ دوبارہ منسلک ہو رہی ہے۔ آپ کا متن محفوظ ہے۔' },
        'network-lost': { en: 'Voice typing lost its connection. Your text is kept. Press Start voice typing to carry on.', ur: 'آواز سے ٹائپنگ کا رابطہ ٹوٹ گیا۔ آپ کا متن محفوظ ہے۔ جاری رکھنے کے لیے آواز سے ٹائپنگ شروع کریں دبائیں۔' },
        'not-supported': { en: 'Not supported', ur: 'معاونت دستیاب نہیں' },
        'listening-ellipsis': { en: 'Listening…', ur: 'سن رہا ہے…' },
        'speak-naturally': { en: 'Speak naturally in Urdu. Your words will appear in the text box.', ur: 'اردو میں قدرتی انداز میں بولیں۔ آپ کے الفاظ ٹیکسٹ باکس میں ظاہر ہوں گے۔' },
        'done-edit': { en: 'Done. Edit anything you want, then copy or keep writing.', ur: 'مکمل ہو گیا۔ جو چاہیں تبدیل کریں، پھر کاپی کریں یا لکھنا جاری رکھیں۔' },
        copied: { en: 'Urdu text copied.', ur: 'اردو متن کاپی ہو گیا۔' },
        'copy-blocked': { en: 'Copy was blocked. Select the text and copy it manually.', ur: 'کاپی مسدود ہو گئی۔ متن منتخب کر کے دستی طور پر کاپی کریں۔' },
        'share-blocked': { en: 'Sharing was blocked. Copy the text and share it manually.', ur: 'شیئر کرنا مسدود ہو گیا۔ متن کاپی کر کے دستی طور پر شیئر کریں۔' },
        'copy-first': { en: 'Copy the text first, then open the next tool.', ur: 'پہلے متن کاپی کریں، پھر اگلا ٹول کھولیں۔' },
        'unsupported-note': { en: 'Voice typing is not available in this browser. Try another supported browser or continue with normal Urdu typing.', ur: 'آواز سے ٹائپنگ اس براؤزر میں دستیاب نہیں۔ کوئی دوسرا معاون براؤزر آزمائیں یا معمول کے مطابق اردو ٹائپ کرتے رہیں۔' },
        'ready-note': { en: 'Ready when you are. Press Start voice typing and speak Urdu.', ur: 'جب آپ تیار ہوں، آواز سے ٹائپنگ شروع کریں دبائیں اور اردو بولیں۔' },
        'could-not-start-yet': { en: 'Voice typing could not start yet. Wait a moment and try again.', ur: 'آواز سے ٹائپنگ ابھی شروع نہیں ہو سکی۔ تھوڑی دیر انتظار کر کے دوبارہ کوشش کریں۔' },
        'mic-blocked': { en: 'Microphone access was blocked. Allow it in your browser settings and try again.', ur: 'مائیک تک رسائی مسدود کر دی گئی۔ براؤزر کی ترتیبات میں اجازت دیں اور دوبارہ کوشش کریں۔' },
        'no-mic': { en: 'No microphone was available. Check your microphone and try again.', ur: 'کوئی مائیک دستیاب نہیں تھا۔ اپنا مائیک چیک کر کے دوبارہ کوشش کریں۔' },
        'no-speech-heard': { en: 'I did not hear any speech. Try again and start speaking after Listening appears.', ur: 'کوئی آواز سنائی نہیں دی۔ دوبارہ کوشش کریں اور ‘سن رہا ہے’ ظاہر ہونے کے بعد بولنا شروع کریں۔' },
        'network-error': { en: 'Voice typing could not connect. Check your internet connection and try again.', ur: 'آواز سے ٹائپنگ منسلک نہیں ہو سکی۔ اپنا انٹرنیٹ کنکشن چیک کر کے دوبارہ کوشش کریں۔' },
        'network-offline': { en: 'You’re offline. Voice typing needs an internet connection. You can still type Urdu with English letters in WriteUrdu.', ur: 'آپ آف لائن ہیں۔ آواز سے ٹائپنگ کے لیے انٹرنیٹ کنکشن ضروری ہے۔ آپ رائٹ اردو میں انگریزی حروف سے اردو لکھ سکتے ہیں۔' },
        'network-service': { en: 'Your browser couldn’t reach its speech service. Try again, or use Chrome or Safari. Some browsers, such as Brave, don’t support voice typing.', ur: 'آپ کا براؤزر آواز پہچاننے کی سروس سے رابطہ نہیں کر سکا۔ دوبارہ کوشش کریں، یا کروم یا سفاری استعمال کریں۔ کچھ براؤزر، جیسے بریو، آواز سے ٹائپنگ کی سہولت نہیں دیتے۔' },
        'network-repeat': { en: 'Voice typing isn’t working in this browser right now. Type Urdu with English letters in WriteUrdu instead, or open this page in Chrome or Safari.', ur: 'اس وقت اس براؤزر میں آواز سے ٹائپنگ کام نہیں کر رہی۔ اس کے بجائے رائٹ اردو میں انگریزی حروف سے اردو لکھیں، یا یہ صفحہ کروم یا سفاری میں کھولیں۔' },
        'start-timeout': { en: 'Voice typing didn’t start in this browser. Try again, or type Urdu with English letters in WriteUrdu.', ur: 'اس براؤزر میں آواز سے ٹائپنگ شروع نہیں ہوئی۔ دوبارہ کوشش کریں، یا رائٹ اردو میں انگریزی حروف سے اردو لکھیں۔' },
        'lang-not-supported': { en: 'Urdu voice typing is not available in this browser.', ur: 'اس براؤزر میں اردو آواز سے ٹائپنگ دستیاب نہیں۔' },
        aborted: { en: 'Voice typing stopped.', ur: 'آواز سے ٹائپنگ رک گئی۔' },
        'generic-error': { en: 'Voice typing could not continue. You can still type Urdu normally in WriteUrdu.', ur: 'آواز سے ٹائپنگ جاری نہیں رہ سکی۔ آپ اب بھی رائٹ اردو میں معمول کے مطابق اردو ٹائپ کر سکتے ہیں۔' },
        'export-pdf-title': { en: 'Export PDF', ur: 'PDF ایکسپورٹ کریں' },
        'export-png-title': { en: 'Export PNG', ur: 'PNG ایکسپورٹ کریں' },
        'export-svg-title': { en: 'Export SVG', ur: 'SVG ایکسپورٹ کریں' },
        'export-pdf-success': { en: 'PDF exported successfully.', ur: 'PDF کامیابی سے ایکسپورٹ ہو گئی۔' },
        'export-png-success': { en: 'PNG image exported successfully.', ur: 'PNG تصویر کامیابی سے ایکسپورٹ ہو گئی۔' },
        'export-svg-success': { en: 'SVG image exported successfully.', ur: 'SVG تصویر کامیابی سے ایکسپورٹ ہو گئی۔' },
        'export-pdf-error': { en: 'PDF export failed. Please try again.', ur: 'PDF ایکسپورٹ نہیں ہو سکی۔ دوبارہ کوشش کریں۔' },
        'export-png-error': { en: 'PNG export failed. Please try again.', ur: 'PNG ایکسپورٹ نہیں ہو سکی۔ دوبارہ کوشش کریں۔' },
        'export-svg-error': { en: 'SVG export failed. Please try again.', ur: 'SVG ایکسپورٹ نہیں ہو سکی۔ دوبارہ کوشش کریں۔' },
        'export-unavailable': { en: 'Export is unavailable right now. Please try again.', ur: 'ایکسپورٹ اس وقت دستیاب نہیں۔ دوبارہ کوشش کریں۔' }
    };

    function isUrduLocale() { return document.documentElement.lang === 'ur'; }
    function t(key) { return STR[key][isUrduLocale() ? 'ur' : 'en']; }

    function setNotice(messageKey, type) {
        currentNoticeKey = messageKey;
        notice.textContent = messageKey ? t(messageKey) : '';
        notice.className = 'urdu-tool-notice' + (type ? ' ' + type : '');
    }

    function setStatus(stateKey) {
        currentStateKey = stateKey;
        statusPill.textContent = t(stateKey);
        root.setAttribute('data-voice-state', stateKey);
    }

    function hasText() {
        return Boolean(String(transcript.value || '').trim());
    }

    function refreshActions() {
        var ready = hasText();
        copyButton.disabled = !ready;
        if (whatsappButton) whatsappButton.disabled = !ready;
        cleanButton.disabled = !ready;
        editorButton.disabled = !ready;
        clearButton.disabled = !ready && !listening;
        exportButtons.forEach(function (button) { button.disabled = !ready; });
    }

    function mountExportActions() {
        var actionBar = transcript.parentNode && transcript.parentNode.querySelector('.urdu-tool-actions');
        if (!actionBar || actionBar.querySelector('[data-voice-export]')) return;
        var insertionPoint = whatsappButton || actionBar.querySelector('[data-wu-community-toolbar-slot]') || null;
        ['pdf', 'png', 'svg'].forEach(function (format) {
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'urdu-tool-button';
            button.setAttribute('data-voice-export', format);
            button.textContent = format.toUpperCase();
            button.title = t('export-' + format + '-title');
            button.setAttribute('aria-label', t('export-' + format + '-title'));
            button.disabled = true;
            button.addEventListener('click', function () { exportTranscript(format, button); });
            actionBar.insertBefore(button, insertionPoint);
            exportButtons.push(button);
        });
    }

    async function exportTranscript(format, button) {
        if (!hasText()) return;
        var runtime = window.WriteUrduExport;
        if (!runtime || typeof runtime.renderCanvas !== 'function' || typeof runtime.withBusyButton !== 'function') {
            setNotice('export-unavailable', 'error');
            return;
        }
        try {
            await runtime.withBusyButton(button, async function () {
                var options = format === 'pdf' ? { skipCredit: true } : undefined;
                var canvas = await runtime.renderCanvas(transcript, options);
                var filename = typeof runtime.safeFilename === 'function' ? runtime.safeFilename('write-urdu', 'write-urdu') : 'write-urdu';
                if (format === 'png') {
                    runtime.downloadData(canvas.toDataURL('image/png'), filename + '.png');
                } else if (format === 'svg') {
                    runtime.downloadSvg(canvas, filename);
                } else {
                    await runtime.downloadPdf(canvas, filename);
                }
            });
            setNotice('export-' + format + '-success', 'success');
            if (format === 'svg' && window.WriteUrduTelemetry && typeof window.WriteUrduTelemetry.trackOutcome === 'function') {
                window.WriteUrduTelemetry.trackOutcome('export_completed', { format: 'svg', success: true });
            }
        } catch (error) {
            console.error(error);
            setNotice('export-' + format + '-error', 'error');
        }
    }

    function friendlyErrorKey(category, info) {
        info = info || {};
        if (category === 'permission-denied') return 'mic-blocked';
        if (category === 'audio-capture') return 'no-mic';
        if (category === 'no-speech') return 'no-speech-heard';
        if (category === 'network') return info.offline ? 'network-offline' : (info.repeat ? 'network-repeat' : 'network-service');
        if (category === 'language-not-supported') return 'lang-not-supported';
        if (category === 'aborted') return 'aborted';
        if (category === 'start-failed') return info.timeout ? 'start-timeout' : 'could-not-start-yet';
        return 'generic-error';
    }

    function errorState(category) {
        if (category === 'permission-denied') return 'permission-blocked';
        if (category === 'no-speech') return 'no-speech-detected';
        if (category === 'start-failed') return 'could-not-start';
        return 'voice-typing-error';
    }

    var controller = window.WriteUrduVoiceInput.create({
        lang: 'ur-PK',
        interimResults: true,
        continuous: true,
        onState: function (state) {
            if (state === 'listening') setStatus('listening');
            if (state === 'hearing-speech') setStatus('hearing-speech');
        },
        onStart: function () {
            var automatic = automaticStart;
            automaticStart = false;
            listening = true;
            if (!automatic) {
                startedAt = Date.now();
                finalCommittedSinceStart = false;
                voiceTelemetry('started');
            }
            startButton.hidden = true;
            stopButton.hidden = false;
            interim.textContent = t('listening-ellipsis');
            setStatus('listening');
            setNotice('speak-naturally', 'success');
            refreshActions();
        },
        onInterim: function (text) {
            interim.textContent = text || (listening ? t('listening-ellipsis') : '');
        },
        onFinal: function (text) {
            transcriptTarget.insertText(text);
            if (/[\u0600-\u06FF]/.test(String(text || ''))) finalCommittedSinceStart = true;
            if (String(text || '').trim()) {
                sessionHadText = true;
                heardSinceStart = true;
            }
            voiceTelemetry('final');
            interim.textContent = listening ? t('listening-ellipsis') : '';
            refreshActions();
        },
        onError: function (category, info) {
            if (category === 'aborted') {
                setStatus(hasText() ? 'text-ready' : 'ready');
                return;
            }
            voiceTelemetry('error', category);
            var offline = Boolean(info && info.offline);
            if (category === 'network' && heardSinceStart && !offline) {
                heardSinceStart = false;
                reconnectPending = true;
                setStatus('reconnecting');
                setNotice('network-reconnecting', 'success');
                return;
            }
            automaticStart = false;
            setNotice(category === 'network' && sessionHadText && !offline ? 'network-lost' : friendlyErrorKey(category, info), 'error');
            setStatus(errorState(category));
        },
        onEnd: function () {
            interim.textContent = '';
            if (reconnectPending) {
                reconnectPending = false;
                reconnectTimer = window.setTimeout(reconnect, RECONNECT_DELAY_MS);
                return;
            }
            finishSession();
        }
    });

    function clearReconnect() {
        reconnectPending = false;
        if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }

    function reconnect() {
        reconnectTimer = null;
        if (document.hidden) {
            // Never reopen the microphone in a tab the writer has left.
            finishSession();
            return;
        }
        automaticStart = true;
        if (controller.start()) return;
        automaticStart = false;
        setNotice('network-lost', 'error');
        setStatus('voice-typing-error');
        finishSession();
    }

    function finishSession() {
        listening = false;
        startButton.hidden = false;
        stopButton.hidden = true;
        interim.textContent = '';
        if (['permission-blocked', 'no-speech-detected', 'voice-typing-error', 'could-not-start'].indexOf(currentStateKey) === -1) {
            setStatus(hasText() ? 'text-ready' : 'ready');
            if (startedAt && hasText()) setNotice('done-edit', 'success');
        }
        refreshActions();
        var successfulIdleCommit = finalCommittedSinceStart && hasText();
        finalCommittedSinceStart = false;
        if (successfulIdleCommit) {
            document.dispatchEvent(new CustomEvent('write-urdu:voice-success-idle', { detail: { workspace: 'voice-typing' } }));
        }
    }

    function restorePageIdentity() {
        statusPill.textContent = t(currentStateKey);
        startButton.textContent = t(startButton.disabled ? 'voice-typing-unavailable' : 'start-voice-typing');
        supportNote.textContent = t(controller.isSupported() ? 'ready-note' : 'unsupported-note');
        if (currentNoticeKey) notice.textContent = t(currentNoticeKey);
        if (listening && !interim.textContent) interim.textContent = t('listening-ellipsis');
        exportButtons.forEach(function (button) {
            var format = button.getAttribute('data-voice-export');
            button.title = t('export-' + format + '-title');
            button.setAttribute('aria-label', t('export-' + format + '-title'));
        });
    }

    function startRecognition() {
        if (!controller.isSupported() || listening) return;
        clearReconnect();
        sessionHadText = false;
        heardSinceStart = false;
        setNotice(null);
        controller.start();
    }

    function stopRecognition() {
        if (reconnectTimer !== null) {
            clearReconnect();
            finishSession();
            return;
        }
        reconnectPending = false;
        controller.stop();
    }

    function abortRecognition() {
        clearReconnect();
        controller.abort();
        listening = false;
    }

    function copyTranscript() {
        var text = String(transcript.value || '');
        if (!text.trim()) return;
        var promise;
        if (navigator.clipboard && window.isSecureContext) promise = navigator.clipboard.writeText(text);
        else {
            transcript.focus();
            transcript.select();
            promise = document.execCommand('copy') ? Promise.resolve() : Promise.reject(new Error('copy'));
        }
        promise.then(function () {
            setNotice('copied', 'success');
            if (window.WriteUrduTelemetry) window.WriteUrduTelemetry.trackOutcome('copy_completed', { format: 'clipboard', success: true });
        }).catch(function () { setNotice('copy-blocked', 'error'); });
    }

    function shareToWhatsApp() {
        var text = String(transcript.value || '').trim();
        if (!text) return;
        if (typeof navigator.share === 'function') {
            navigator.share({ title: 'Write Urdu', text: text }).catch(function (error) {
                if (error && error.name === 'AbortError') return;
                var shareWindow = window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
                if (shareWindow) shareWindow.opener = null;
            });
            return;
        }
        var shareWindow = window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
        if (shareWindow) shareWindow.opener = null;
        else setNotice('share-blocked', 'error');
    }

    function handoff(target) {
        var text = String(transcript.value || '');
        if (!text.trim()) return;
        function go() {
            if (window.WriteUrduTelemetry) window.WriteUrduTelemetry.track('tool_handoff', { target_route: target });
            abortRecognition();
            window.location.assign(target);
        }
        var Handoff = window.WriteUrduTextHandoff;
        if (Handoff && Handoff.store(text, target)) {
            go();
            return;
        }
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(go).catch(function () { setNotice('copy-first', 'error'); });
        } else setNotice('copy-first', 'error');
    }

    if (!controller.isSupported()) {
        setStatus('not-supported');
        startButton.disabled = true;
        startButton.textContent = t('voice-typing-unavailable');
        supportNote.textContent = t('unsupported-note');
        supportNote.classList.add('is-warning');
    } else {
        setStatus('ready');
        supportNote.textContent = t('ready-note');
    }

    mountExportActions();

    document.addEventListener('write-urdu:locale-change', restorePageIdentity);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', restorePageIdentity);
    else restorePageIdentity();

    startButton.addEventListener('click', startRecognition);
    stopButton.addEventListener('click', stopRecognition);
    clearButton.addEventListener('click', function () {
        abortRecognition();
        transcript.value = '';
        interim.textContent = '';
        setStatus(controller.isSupported() ? 'ready' : 'not-supported');
        setNotice(null);
        startButton.hidden = false;
        stopButton.hidden = true;
        refreshActions();
        transcript.focus();
    });
    copyButton.addEventListener('click', copyTranscript);
    if (whatsappButton) whatsappButton.addEventListener('click', shareToWhatsApp);
    cleanButton.addEventListener('click', function () { handoff('/urdu-text-cleaner'); });
    editorButton.addEventListener('click', function () { handoff('/'); });
    transcript.addEventListener('input', refreshActions);

    refreshActions();
}());