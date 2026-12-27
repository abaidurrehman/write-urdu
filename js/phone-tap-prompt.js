/*
 * Phone tap prompt for the Basic Writer (2026-12-27 test).
 *
 * On phones most Basic Writer visitors never tap the writing box, while
 * nearly everyone who taps it goes on to type. This shows a clear
 * "Tap here to write" prompt over the empty box on phones only. The prompt is
 * a label with pointer-events:none, so a tap always lands on the real
 * textarea; it hides as soon as the box is focused, holds text or voice typing
 * is running. Desktop and tablet are untouched.
 */
(function () {
    'use strict';

    var PHONE_QUERY = '(max-width: 767px)';
    var ACTIVE_VOICE = /^(starting|listening|hearing|reconnecting)$/;
    var COPY = {
        en: { title: 'Tap here to write', direct: 'Type with your phone’s Urdu keyboard' },
        ur: { title: 'لکھنے کے لیے یہاں ٹیپ کریں', direct: 'اپنے فون کے اردو کی بورڈ سے لکھیں' }
    };
    var EXAMPLE = 'mera khayal hai → میرا خیال ہے';

    function start() {
        var area = document.getElementById('transliterateTextarea');
        var host = area && area.parentElement;
        if (!area || !host || !window.matchMedia) return;
        var phone = window.matchMedia(PHONE_QUERY);

        var prompt = document.createElement('div');
        prompt.className = 'wu-tap-prompt';
        prompt.setAttribute('data-wu-tap-prompt', '');
        prompt.setAttribute('aria-hidden', 'true');
        prompt.hidden = true;
        prompt.innerHTML = '<span class="wu-tap-prompt-title"><span class="wu-tap-prompt-icon">✎</span> <span data-wu-tap-title></span></span>' +
            '<span class="wu-tap-prompt-hint" data-wu-tap-hint></span>';
        host.insertBefore(prompt, area.nextSibling);
        if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

        var timer = null;

        function locale() { return /^ur/i.test(document.documentElement.lang || '') ? 'ur' : 'en'; }
        function voiceActive() {
            var nodes = document.querySelectorAll('[data-voice-state]');
            for (var i = 0; i < nodes.length; i += 1) if (ACTIVE_VOICE.test(nodes[i].getAttribute('data-voice-state') || '')) return true;
            return false;
        }

        function place() {
            prompt.style.top = area.offsetTop + 'px';
            prompt.style.height = Math.min(area.offsetHeight, 200) + 'px';
        }

        function render() {
            var copy = COPY[locale()];
            var direct = area.dataset.inputMode === 'direct';
            prompt.querySelector('[data-wu-tap-title]').textContent = copy.title;
            var hint = prompt.querySelector('[data-wu-tap-hint]');
            hint.textContent = direct ? copy.direct : EXAMPLE;
            hint.setAttribute('dir', direct ? 'auto' : 'ltr');
        }

        function update() {
            var show = phone.matches && !area.value && document.activeElement !== area && !voiceActive();
            if (show) { render(); place(); }
            prompt.hidden = !show;
            area.classList.toggle('wu-tap-prompt-active', show);
            // Restored drafts and handoffs can fill the box without an input
            // event, so check cheaply while the prompt is showing.
            if (show && !timer) timer = window.setInterval(update, 1000);
            if (!show && timer) { window.clearInterval(timer); timer = null; }
        }

        ['focus', 'blur', 'input', 'change'].forEach(function (name) { area.addEventListener(name, update); });
        document.addEventListener('write-urdu:input-mode-change', update);
        document.addEventListener('write-urdu:locale-change', update);
        window.addEventListener('resize', update);
        if (phone.addEventListener) phone.addEventListener('change', update);
        if (window.MutationObserver) {
            new MutationObserver(update).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-voice-state'] });
        }
        update();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
}());
