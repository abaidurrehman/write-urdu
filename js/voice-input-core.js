(function (root, factory) {
    'use strict';
    var api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.WriteUrduVoiceInput = api;
}(typeof window !== 'undefined' ? window : null, function () {
    'use strict';

    var ERROR_CATEGORIES = {
        'not-allowed': 'permission-denied',
        'service-not-allowed': 'permission-denied',
        'audio-capture': 'audio-capture',
        'no-speech': 'no-speech',
        network: 'network',
        'language-not-supported': 'language-not-supported',
        aborted: 'aborted'
    };

    function recognitionConstructor(host) {
        return host && (host.SpeechRecognition || host.webkitSpeechRecognition) || null;
    }

    function errorCategory(code) {
        return ERROR_CATEGORIES[String(code || '')] || 'unknown';
    }

    // Where the microphone setting lives differs by browser, so blocked-mic
    // help names the right place. In-app browsers (Facebook, Instagram,
    // TikTok, Android WebViews) usually cannot use voice typing at all.
    function browserKind(nav) {
        var ua = String(nav && nav.userAgent || '');
        if (/FBAN|FBAV|FB_IAB|FBIOS|Instagram|Line\/|Snapchat|TikTok|musical_ly|BytedanceWebview|; wv\)/i.test(ua)) return 'in-app';
        var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && Number(nav && nav.maxTouchPoints) > 1);
        if (ios) return /CriOS|FxiOS|EdgiOS/.test(ua) ? 'ios-app' : 'ios';
        if (/Android/.test(ua)) return 'android';
        return 'desktop';
    }

    function create(options) {
        options = options || {};
        var host = options.host || (typeof window !== 'undefined' ? window : null);
        var documentRef = options.document || (host && host.document) || null;
        var Recognition = options.Recognition || recognitionConstructor(host);
        var recognition = null;
        var active = false;
        var destroyed = false;
        var processedFinalResults = [];
        // A 'network' error has two common causes: the device is offline, or
        // the browser exposes recognition without a working speech service
        // (Brave, plain Chromium builds, some Android WebViews), where every
        // retry fails. Report which, and whether it keeps happening, so the UI
        // can stop asking the writer to try again.
        var consecutiveNetworkErrors = 0;
        // Some of those browsers never fire start or error at all. Release the
        // UI if a start produces no response.
        var START_TIMEOUT_MS = Number(options.startTimeoutMs) > 0 ? Number(options.startTimeoutMs) : 8000;
        var startWatchdog = null;

        function call(name, value, extra) {
            if (typeof options[name] === 'function') options[name](value, extra);
        }

        function isOffline() {
            var nav = host && host.navigator;
            return Boolean(nav && nav.onLine === false);
        }

        function errorInfo(category, timeout) {
            return {
                offline: category === 'network' && isOffline(),
                repeat: category === 'network' && consecutiveNetworkErrors >= 2,
                timeout: Boolean(timeout)
            };
        }

        function clearStartWatchdog() {
            if (startWatchdog === null) return;
            var clear = host && typeof host.clearTimeout === 'function' ? host.clearTimeout.bind(host) : (typeof clearTimeout === 'function' ? clearTimeout : null);
            if (clear) clear(startWatchdog);
            startWatchdog = null;
        }

        function armStartWatchdog() {
            clearStartWatchdog();
            var schedule = host && typeof host.setTimeout === 'function' ? host.setTimeout.bind(host) : (typeof setTimeout === 'function' ? setTimeout : null);
            if (!schedule) return;
            startWatchdog = schedule(function () {
                startWatchdog = null;
                if (destroyed || !active) return;
                var stale = recognition;
                active = false;
                recognition = null;
                if (stale) {
                    stale.onstart = stale.onaudiostart = stale.onspeechstart = stale.onresult = stale.onerror = stale.onend = null;
                    try { stale.abort(); } catch (error) { /* already stopped */ }
                }
                call('onError', 'start-failed', errorInfo('start-failed', true));
                setState('ended');
                call('onEnd');
            }, START_TIMEOUT_MS);
        }

        function setState(state) {
            call('onState', state);
        }

        // A content-free signal that dictated text is about to be inserted, so
        // the daily word counter (js/word-count.js) can count it as spoken.
        function announceSpokenText() {
            try {
                if (documentRef && host && typeof host.CustomEvent === 'function') documentRef.dispatchEvent(new host.CustomEvent('write-urdu:voice-text'));
            } catch (error) { /* counting is optional */ }
        }

        function handleResult(event) {
            if (destroyed || !event || !event.results) return;
            var interim = '';
            var start = Math.max(0, Number(event.resultIndex) || 0);
            for (var i = start; i < event.results.length; i += 1) {
                var result = event.results[i];
                var phrase = result && result[0] && result[0].transcript != null ? String(result[0].transcript) : '';
                if (!phrase) continue;
                if (result.isFinal) {
                    if (processedFinalResults.indexOf(result) >= 0) continue;
                    processedFinalResults.push(result);
                    consecutiveNetworkErrors = 0;
                    announceSpokenText();
                    call('onFinal', phrase);
                } else {
                    interim += (interim ? ' ' : '') + phrase.trim();
                }
            }
            call('onInterim', interim);
        }

        function configureRecognition() {
            if (!Recognition || destroyed) return null;
            var instance = new Recognition();
            instance.lang = options.lang || 'ur-PK';
            instance.continuous = options.continuous !== false;
            instance.interimResults = options.interimResults !== false;
            instance.maxAlternatives = 1;
            instance.onstart = function () {
                if (destroyed) return;
                clearStartWatchdog();
                active = true;
                setState('listening');
                call('onStart');
            };
            instance.onaudiostart = function () { if (!destroyed) setState('listening'); };
            instance.onspeechstart = function () { if (!destroyed) setState('hearing-speech'); };
            instance.onresult = handleResult;
            instance.onerror = function (event) {
                if (destroyed) return;
                clearStartWatchdog();
                var category = errorCategory(event && event.error);
                if (category === 'network') consecutiveNetworkErrors += 1;
                call('onError', category, errorInfo(category, false));
            };
            instance.onend = function () {
                if (destroyed) return;
                clearStartWatchdog();
                active = false;
                call('onInterim', '');
                setState('ended');
                call('onEnd');
            };
            return instance;
        }

        function start() {
            if (destroyed || !Recognition || active) return false;
            if (!recognition) recognition = configureRecognition();
            if (!recognition) return false;
            processedFinalResults = [];
            active = true;
            setState('starting');
            try {
                armStartWatchdog();
                recognition.start();
                return true;
            } catch (error) {
                clearStartWatchdog();
                active = false;
                call('onError', 'start-failed', errorInfo('start-failed', false));
                setState('ended');
                call('onEnd');
                return false;
            }
        }

        function stop() {
            if (destroyed || !recognition || !active) return false;
            try {
                recognition.stop();
                return true;
            } catch (error) {
                return false;
            }
        }

        function abort() {
            if (!recognition) return false;
            active = false;
            try {
                recognition.abort();
                return true;
            } catch (error) {
                return false;
            }
        }

        function handleVisibilityChange() {
            if (documentRef && documentRef.hidden && active) stop();
        }

        function handlePageHide() {
            if (active) abort();
        }

        function destroy() {
            if (destroyed) return;
            clearStartWatchdog();
            if (active) abort();
            destroyed = true;
            if (documentRef && typeof documentRef.removeEventListener === 'function') documentRef.removeEventListener('visibilitychange', handleVisibilityChange);
            if (host && typeof host.removeEventListener === 'function') host.removeEventListener('pagehide', handlePageHide);
            if (recognition) {
                recognition.onstart = null;
                recognition.onaudiostart = null;
                recognition.onspeechstart = null;
                recognition.onresult = null;
                recognition.onerror = null;
                recognition.onend = null;
            }
            recognition = null;
        }

        if (documentRef && typeof documentRef.addEventListener === 'function') documentRef.addEventListener('visibilitychange', handleVisibilityChange);
        if (host && typeof host.addEventListener === 'function') host.addEventListener('pagehide', handlePageHide);

        return {
            isSupported: function () { return Boolean(Recognition); },
            isActive: function () { return active; },
            start: start,
            stop: stop,
            abort: abort,
            destroy: destroy
        };
    }

    return {
        create: create,
        recognitionConstructor: recognitionConstructor,
        errorCategory: errorCategory,
        browserKind: browserKind
    };
}));
