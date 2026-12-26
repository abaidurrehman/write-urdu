(function (root, factory) {
    'use strict';
    var registry = null;
    if (typeof module === 'object' && module.exports) {
        try { registry = require('./workspace-journey-registry.js'); } catch (error) { registry = null; }
    } else if (root) {
        registry = root.WriteUrduWorkspaceRegistry || null;
    }
    var api = factory(root, registry);
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.WriteUrduWorkspaceNextStep = api;
}(typeof window !== 'undefined' ? window : null, function (root, Registry) {
    'use strict';

    var MAX_VISIBLE = 3;
    // The Urdu pages share this panel. Labels come from the registry in English and are shown in Urdu when the page
    // language is Urdu (static /urdu/ pages, or the language switch on an English page).
    var URDU_TEXT = {
        'Continue with…': 'آگے بڑھیں…',
        'What do you want to do next?': 'اب آپ کیا کرنا چاہتے ہیں؟',
        'Choose the next workspace for the Urdu text you just prepared.': 'اپنے تیار کیے ہوئے اردو متن کے لیے اگلا ٹول منتخب کریں۔',
        'More ways to continue': 'آگے بڑھنے کے مزید طریقے',
        'More options': 'مزید اختیارات',
        'Create a card': 'کارڈ بنائیں',
        'Create a card with this text': 'اس متن سے کارڈ بنائیں',
        'Make a QR code from this text': 'اس متن سے QR کوڈ بنائیں',
        'Format this as a document': 'اسے دستاویز کی شکل دیں',
        'Fix this Urdu text': 'اس اردو متن کو درست کریں',
        'Continue writing': 'لکھنا جاری رکھیں',
        'Start from a template': 'ٹیمپلیٹ سے شروع کریں',
        'Basic writer': 'بنیادی ایڈیٹر',
        'Card Studio': 'کارڈ اسٹوڈیو',
        'QR Code Generator': 'QR کوڈ جنریٹر',
        'Rich Text Editor': 'رچ ٹیکسٹ ایڈیٹر',
        'Urdu Text Cleaner & RTL Fixer': 'اردو ٹیکسٹ کلینر',
        'Template Library': 'ٹیمپلیٹ لائبریری'
    };

    function pageIsUrdu() {
        var lang = root && root.document && root.document.documentElement.getAttribute('lang');
        return /^ur/i.test(lang || '');
    }

    function t(text) {
        return pageIsUrdu() && URDU_TEXT[text] ? URDU_TEXT[text] : text;
    }
    var CAPTURE_WORKSPACES = ['image-to-urdu-text', 'voice-typing', 'inpage-converter'];
    var SHARED_WORKSPACES = ['basic-writer', 'urdu-keyboard', 'rich-editor', 'text-cleaner'].concat(CAPTURE_WORKSPACES);
    var BIND_TIMEOUT_MS = 6000;
    // WU-PLAT-002H E2 bucket: short text may show Card beside the primary
    // action. Length is the only signal; the text itself never chooses.
    var CARD_SHORT_MIN = 20;
    var CARD_SHORT_MAX = 499;
    var CARD_PREVIEW_CHARS = 80;
    var OCR_WATCH_ATTEMPTS = 240;
    var cleanupObserver = null;
    var cleanupTimer = null;

    function normalizeRoute(value) {
        if (root && root.WriteUrduLocaleRoute && typeof root.WriteUrduLocaleRoute.productPath === 'function') return root.WriteUrduLocaleRoute.productPath(value || '/');
        if (Registry && typeof Registry.normalizeRoute === 'function') return Registry.normalizeRoute(value);
        var path = String(value || '/').split('?')[0].split('#')[0] || '/';
        if (path === '/index' || path === '/index.html') path = '/';
        if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
        if (path.endsWith('.html')) path = path.slice(0, -5);
        return path || '/';
    }

    function currentWorkspace() {
        if (!Registry || typeof Registry.findByRoute !== 'function') return null;
        return Registry.findByRoute(normalizeRoute(root && root.location && root.location.pathname || '/'));
    }

    function classifyWorkspace(workspace) {
        if (!workspace || workspace.status !== 'current') return 'unavailable';
        if (SHARED_WORKSPACES.indexOf(workspace.id) >= 0) return 'shared-recommendations';
        var next = Array.isArray(workspace.next) ? workspace.next : [];
        if (!next.length || next.every(function (edge) { return edge.type === 'embedded'; })) return 'embedded-endpoint';
        return 'native-continuation';
    }

    function targetDescriptor(edge) {
        return edge && edge.target && Registry && typeof Registry.get === 'function' ? Registry.get(edge.target) : null;
    }

    function targetRoute(edge) {
        var target = targetDescriptor(edge);
        return target && target.routes && target.routes[0] || null;
    }

    function buildModel(workspaceId, context) {
        context = context || {};
        var workspace = Registry && typeof Registry.get === 'function' ? Registry.get(workspaceId) : null;
        if (!workspace) return { workspace: null, mode: 'unavailable', visible: [], more: [], embedded: [] };
        var mode = classifyWorkspace(workspace);
        var hasContent = Boolean(context.hasContent);
        var navigating = (workspace.next || []).filter(function (edge) {
            if (edge.type === 'embedded' || !edge.target) return false;
            var target = targetDescriptor(edge);
            return Boolean(target && target.status === 'current' && targetRoute(edge));
        }).map(function (edge) {
            var target = targetDescriptor(edge);
            return {
                id: edge.id,
                type: edge.type,
                target: edge.target,
                href: targetRoute(edge),
                label: edge.label,
                technicalLabel: target.technicalLabel || target.label,
                payloadKind: edge.payloadKind || null
            };
        });
        if (!hasContent) navigating = [];
        var embedded = (workspace.next || []).filter(function (edge) { return edge.type === 'embedded'; });
        return {
            workspace: workspace,
            mode: mode,
            visible: navigating.slice(0, MAX_VISIBLE),
            more: navigating.slice(MAX_VISIBLE),
            embedded: embedded
        };
    }

    function modelSignature(workspaceId, model) {
        return [
            workspaceId,
            model.visible.map(function (action) { return action.id; }).join(','),
            model.more.map(function (action) { return action.id; }).join(','),
            model.visible.length ? 'visible' : 'hidden',
            pageIsUrdu() ? 'ur' : 'en'
        ].join('|');
    }

    function textFromTinyMce() {
        var editor = root && root.tinymce && root.tinymce.get && root.tinymce.get('basic-example');
        return editor && editor.initialized ? String(editor.getContent({ format: 'text' }) || '').trim() : '';
    }

    function inPageProducesUnicode() {
        if (!root || !root.document) return false;
        var unicodeMode = root.document.querySelector('[data-inpage-mode="legacy-to-unicode"]');
        return Boolean(unicodeMode && unicodeMode.getAttribute('aria-pressed') === 'true');
    }

    function currentText(workspaceId) {
        if (!root || !root.document) return '';
        if (workspaceId === 'basic-writer') {
            var basic = root.document.getElementById('transliterateTextarea');
            return basic ? String(basic.value || '').trim() : '';
        }
        if (workspaceId === 'urdu-keyboard') {
            var keyboard = root.document.getElementById('write');
            return keyboard ? String(keyboard.value || '').trim() : '';
        }
        if (workspaceId === 'rich-editor') return textFromTinyMce();
        if (workspaceId === 'text-cleaner') {
            var cleaner = root.document.getElementById('cleanerResult');
            return cleaner ? String(cleaner.value || '').trim() : '';
        }
        if (workspaceId === 'image-to-urdu-text') {
            var ocr = root.document.getElementById('ocrResult');
            return ocr ? String(ocr.value || '').trim() : '';
        }
        if (workspaceId === 'voice-typing') {
            var voice = root.document.getElementById('voiceTranscript');
            return voice ? String(voice.value || '').trim() : '';
        }
        if (workspaceId === 'inpage-converter') {
            if (!inPageProducesUnicode()) return '';
            var inpage = root.document.getElementById('inpageResult');
            return inpage ? String(inpage.value || '').trim() : '';
        }
        return '';
    }

    function mountFor(workspaceId) {
        if (!root || !root.document) return null;
        if (workspaceId === 'basic-writer') {
            // Directly under the editor, ahead of the ad and productivity blocks,
            // so the next step is not a screen away from the text it acts on.
            var demo = root.document.getElementById('demo');
            if (demo && demo.nextElementSibling) return demo.nextElementSibling;
            var seo = root.document.querySelector('.homepage-seo');
            var beforeSeo = seo && seo.previousElementSibling;
            return (beforeSeo && beforeSeo.classList.contains('card')) ? beforeSeo : seo;
        }
        if (workspaceId === 'urdu-keyboard') return root.document.querySelector('.keyboard-supporting-content');
        if (workspaceId === 'rich-editor') return root.document.querySelector('.rich-editor-page .col-12.col-md-9 > .card');
        if (workspaceId === 'text-cleaner' || CAPTURE_WORKSPACES.indexOf(workspaceId) >= 0) {
            return root.document.querySelector('[data-wu-ad-boundary="post-workspace"]');
        }
        return null;
    }

    function ensureStyles() {
        if (!root || !root.document || root.document.querySelector('link[data-wu-workspace-next-step-style]')) return;
        var link = root.document.createElement('link');
        link.rel = 'stylesheet';
        link.href = '/css/workspace-next-step.css';
        link.setAttribute('data-wu-workspace-next-step-style', '');
        root.document.head.appendChild(link);
    }

    function cleanupLegacyUi() {
        if (!root || !root.document) return;
        root.document.querySelectorAll('[data-cleaner-continuity-actions]').forEach(function (node) { node.remove(); });
        root.document.querySelectorAll('[data-wu-journey-panel]:not([data-wu-next-step-version="2"])').forEach(function (node) { node.remove(); });
    }

    function startCleanupGuard() {
        if (!root || !root.document || !root.MutationObserver || cleanupObserver) return;
        cleanupObserver = new root.MutationObserver(cleanupLegacyUi);
        cleanupObserver.observe(root.document.documentElement, { childList: true, subtree: true });
        cleanupTimer = root.setTimeout(function () {
            if (cleanupObserver) cleanupObserver.disconnect();
            cleanupObserver = null;
            cleanupTimer = null;
            cleanupLegacyUi();
        }, BIND_TIMEOUT_MS);
    }

    // Compact (Basic Writer): the primary action, plus Card for short text;
    // everything else sits behind one disclosure.
    function compactSplit(model, textLength) {
        var all = model.visible.concat(model.more);
        var shown = all.slice(0, 1);
        var length = Number(textLength) || 0;
        if (length >= CARD_SHORT_MIN && length <= CARD_SHORT_MAX) {
            var card = all.slice(1).filter(function (action) { return action.target === 'card-studio'; })[0];
            if (card) shown.push(card);
        }
        return { shown: shown, hidden: all.filter(function (action) { return shown.indexOf(action) < 0; }) };
    }

    function actionMarkup(action, primary, withPreview) {
        // The preview is filled with textContent in render(); never put writing in markup.
        var preview = withPreview ? '<span class="wu-continue-card-preview" data-wu-card-preview aria-hidden="true" dir="rtl" lang="ur"></span>' : '';
        // The mini card already shows the text, so the short label is enough and fits narrow screens.
        var label = t(withPreview ? 'Create a card' : action.label);
        return '<a class="wu-continue-action' + (primary ? ' is-primary' : '') + (withPreview ? ' has-card-preview' : '') + '" href="' + action.href + '" data-wu-continuity-target="' + action.target + '" data-wu-next-step-action="' + action.id + '" data-wu-journey="' + action.id + '">' +
            '<strong>' + label + '</strong><small>' + t(action.technicalLabel) + '</small>' + preview + '</a>';
    }

    function panelMarkup(model, compact, textLength) {
        var split = compact ? compactSplit(model, textLength) : { shown: model.visible, hidden: model.more };
        var shown = split.shown;
        var hidden = split.hidden;
        var visible = shown.map(function (action, index) {
            return actionMarkup(action, index === 0, compact && index > 0 && action.target === 'card-studio');
        }).join('');
        var more = hidden.length ?
            '<details class="wu-continue-more"><summary>' + t(compact ? 'More ways to continue' : 'More options') + '</summary><div class="wu-continue-more-actions">' +
            hidden.map(function (action) { return actionMarkup(action, false); }).join('') + '</div></details>' : '';
        return '<p class="wu-continue-eyebrow">' + t('Continue with…') + '</p>' +
            '<h2 id="wu-next-step-title">' + t('What do you want to do next?') + '</h2>' +
            '<p class="wu-continue-copy">' + t('Choose the next workspace for the Urdu text you just prepared.') + '</p>' +
            '<div class="wu-continue-actions' + (shown.length > 1 && compact ? ' has-two' : '') + '">' + visible + '</div>' + more;
    }

    function render() {
        if (!root || !root.document) return false;
        var workspace = currentWorkspace();
        if (!workspace) return false;
        var mode = classifyWorkspace(workspace);
        root.document.body && root.document.body.setAttribute('data-wu-continuation-mode', mode);
        if (mode !== 'shared-recommendations') return false;

        ensureStyles();
        cleanupLegacyUi();
        startCleanupGuard();
        var mount = mountFor(workspace.id);
        if (!mount || !mount.parentNode) return false;

        var text = currentText(workspace.id);
        var model = buildModel(workspace.id, { hasContent: Boolean(text) });
        var compact = workspace.id === 'basic-writer';
        var compactShown = compact ? compactSplit(model, text.length).shown.map(function (action) { return action.id; }).join(',') : '';
        var signature = modelSignature(workspace.id, model) + (compact ? '|compact:' + compactShown : '');
        var panel = root.document.querySelector('[data-wu-next-step-version="2"]');
        if (!panel) {
            panel = root.document.createElement('section');
            panel.className = 'wu-continue-panel';
            panel.setAttribute('data-wu-journey-panel', '');
            panel.setAttribute('data-wu-next-step-version', '2');
            panel.setAttribute('aria-labelledby', 'wu-next-step-title');
            mount.parentNode.insertBefore(panel, mount);
        }
        panel.setAttribute('data-wu-source-workspace', workspace.id);
        panel.classList.toggle('is-compact', compact);
        if (compact) {
            // An ad slot inserted after the panel lands between the editor and
            // the panel; keep the panel first.
            var editorCard = root.document.getElementById('demo');
            if (editorCard && panel.previousElementSibling !== editorCard) editorCard.insertAdjacentElement('afterend', panel);
        }
        if (panel.getAttribute('data-wu-next-step-signature') !== signature) {
            panel.innerHTML = panelMarkup(model, compact, text.length);
            panel.setAttribute('data-wu-next-step-signature', signature);
        }
        var preview = panel.querySelector('[data-wu-card-preview]');
        if (preview) {
            var excerpt = text.length > CARD_PREVIEW_CHARS ? text.slice(0, CARD_PREVIEW_CHARS) + '…' : text;
            if (preview.textContent !== excerpt) preview.textContent = excerpt;
        }
        panel.hidden = model.visible.length === 0;
        panel.setAttribute('aria-hidden', panel.hidden ? 'true' : 'false');
        return !panel.hidden;
    }

    function inputSelector(workspaceId) {
        var selectors = {
            'basic-writer': '#transliterateTextarea',
            'urdu-keyboard': '#write',
            'text-cleaner': '#cleanerResult',
            'image-to-urdu-text': '#ocrResult',
            'voice-typing': '#voiceTranscript',
            'inpage-converter': '#inpageResult'
        };
        return selectors[workspaceId] || null;
    }

    function watchOcrResult(attempt) {
        attempt = Number(attempt) || 0;
        render();
        if (currentText('image-to-urdu-text')) return;
        var status = root && root.document && root.document.querySelector('[data-ocr-status-pill]');
        var label = status ? String(status.textContent || '') : '';
        if (/failed|no text|cancelled/i.test(label)) return;
        if (attempt < OCR_WATCH_ATTEMPTS) root.setTimeout(function () { watchOcrResult(attempt + 1); }, 250);
    }

    function bindCaptureControls(workspaceId) {
        if (!root || !root.document) return;
        if (workspaceId === 'image-to-urdu-text') {
            var start = root.document.querySelector('[data-ocr-start]');
            var clear = root.document.querySelector('[data-ocr-clear]');
            if (start && start.getAttribute('data-wu-next-step-control-bound') !== 'true') {
                start.setAttribute('data-wu-next-step-control-bound', 'true');
                start.addEventListener('click', function () { root.setTimeout(function () { watchOcrResult(0); }, 0); });
            }
            if (clear && clear.getAttribute('data-wu-next-step-control-bound') !== 'true') {
                clear.setAttribute('data-wu-next-step-control-bound', 'true');
                clear.addEventListener('click', function () { root.setTimeout(render, 0); });
            }
        }
        if (workspaceId === 'inpage-converter') {
            root.document.querySelectorAll('[data-inpage-mode],[data-inpage-convert],[data-inpage-swap],[data-inpage-clear]').forEach(function (control) {
                if (control.getAttribute('data-wu-next-step-control-bound') === 'true') return;
                control.setAttribute('data-wu-next-step-control-bound', 'true');
                control.addEventListener('click', function () { root.setTimeout(render, 0); });
            });
        }
    }

    function bindStandardInput(workspaceId) {
        if (!root || !root.document) return;
        var selector = inputSelector(workspaceId);
        var input = selector && root.document.querySelector(selector);
        if (!input || input.getAttribute('data-wu-next-step-bound') === 'true') return;
        input.setAttribute('data-wu-next-step-bound', 'true');
        input.addEventListener('input', render);
        bindCaptureControls(workspaceId);
    }

    function bindRichEditor(attempt) {
        attempt = attempt || 0;
        var editor = root && root.tinymce && root.tinymce.get && root.tinymce.get('basic-example');
        if (editor && editor.initialized) {
            if (!editor.__writeUrduNextStepBound) {
                editor.__writeUrduNextStepBound = true;
                editor.on('input keyup SetContent Undo Redo', render);
            }
            render();
            return;
        }
        if (attempt < 40) root.setTimeout(function () { bindRichEditor(attempt + 1); }, 150);
    }

    function bind() {
        var workspace = currentWorkspace();
        if (!workspace) return;
        var mode = classifyWorkspace(workspace);
        if (root.document && root.document.body) root.document.body.setAttribute('data-wu-continuation-mode', mode);
        if (mode !== 'shared-recommendations') return;
        render();
        if (workspace.id === 'rich-editor') bindRichEditor(0);
        else bindStandardInput(workspace.id);
        root.addEventListener && root.addEventListener('pageshow', render);
        root.document.addEventListener('write-urdu:handoff-imported', function () { root.setTimeout(render, 0); });
        root.document.addEventListener('write-urdu:locale-change', function () { root.setTimeout(render, 0); });
    }

    if (root && root.document) {
        if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', bind);
        else bind();
    }

    return {
        MAX_VISIBLE: MAX_VISIBLE,
        CAPTURE_WORKSPACES: CAPTURE_WORKSPACES.slice(),
        SHARED_WORKSPACES: SHARED_WORKSPACES.slice(),
        normalizeRoute: normalizeRoute,
        classifyWorkspace: classifyWorkspace,
        buildModel: buildModel,
        compactSplit: compactSplit,
        modelSignature: modelSignature,
        currentWorkspace: currentWorkspace,
        currentText: currentText,
        inPageProducesUnicode: inPageProducesUnicode,
        render: render,
        bind: bind
    };
}));
