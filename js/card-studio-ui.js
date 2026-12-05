/* Guided Card Studio UI. This layer owns workflow presentation only; the
   existing renderer and direct-manipulation controller remain the source of
   truth for the card itself. */
(function () {
    'use strict';

    var root;
    var app;
    var core;
    var interaction;
    var social;
    var role = '';
    var roleEnforcing = false;
    var steps = ['content', 'format', 'style', 'export'];
    var useCases = {
        quote: { template: 'classic-nastaliq', preset: 'square' },
        social: { template: 'minimal-white', preset: 'square' },
        story: { template: 'midnight', preset: 'story' },
        // Phone-friendly defaults with a heading first line (WU-UXR-002 Slice L, CARD-UX-026/027).
        greeting: { template: 'classic-nastaliq', preset: 'square', font: 'Noto Nastaliq Urdu', emphasis: 'first-line', backgroundId: 'royal-mughal-emerald' },
        notice: { template: 'minimal-white', preset: 'portrait', font: 'Noto Naskh Arabic', emphasis: 'first-line' }
    };
    // Workflow labels in both languages (WU-UXR-002 Slice K, CARD-UX-023). The card's own fields keep their
    // tables in card-studio.js; this layer owns the steps, modes, toolbar groups, use cases and announcements.
    var UI_COPY = {
        en: {
            steps: { content: ['Content', 'Write your text'], format: ['Format', 'Choose a use case'], style: ['Style', 'Refine the look'], export: ['Export', 'Download and share'] },
            stepAnnounce: '{step} step', needText: 'Add card text before moving to the next step.',
            modeLabel: 'New to Card Studio?', quick: 'Quick mode', advanced: 'Advanced mode', quickOn: 'Quick mode enabled.', advancedOn: 'Advanced controls revealed.',
            groupHistory: 'History', groupWorkspace: 'Workspace', groupExport: 'Export',
            undo: 'Undo', redo: 'Redo', undoTitle: 'Undo last change', redoTitle: 'Redo last change', browseTemplates: 'Browse templates',
            formatEyebrow: 'Start with a strong direction', formatTitle: 'What are you making?', formatIntro: 'Choose a starting point and we’ll set a useful size, layout and style for you.',
            useCases: { quote: ['Quote / Poetry', 'Balanced square card'], social: ['Social post', 'Shareable square design'], story: ['Status / Story', 'Tall mobile-first layout'], greeting: ['Greeting', 'Square card for Eid, birthdays and good wishes'], notice: ['Notice', 'Tall card with a clear heading'], facebook: ['Facebook post', '1200 × 630 wide layout'] },
            useCaseApplied: 'Recommended {name} layout applied.',
            sample: 'Use sample text', clear: 'Clear text', sampleAdded: 'Sample Urdu text added.', cleared: 'Card text cleared.',
            shareImageOnly: 'Send picture', shareImageTitle: 'Send the picture file — no link is created'
        },
        ur: {
            steps: { content: ['متن', 'اپنا متن لکھیں'], format: ['سائز', 'کارڈ کی قسم چنیں'], style: ['انداز', 'شکل نکھاریں'], export: ['مکمل', 'ڈاؤن لوڈ اور شیئر'] },
            stepAnnounce: 'مرحلہ: {step}', needText: 'اگلے مرحلے سے پہلے کارڈ کا متن لکھیں۔',
            modeLabel: 'کارڈ اسٹوڈیو میں نئے ہیں؟', quick: 'آسان', advanced: 'مزید اختیارات', quickOn: 'آسان انداز کھل گیا۔', advancedOn: 'مزید اختیارات کھل گئے۔',
            groupHistory: 'تبدیلیاں', groupWorkspace: 'مزید', groupExport: 'محفوظ کریں',
            undo: 'واپس', redo: 'دوبارہ', undoTitle: 'آخری تبدیلی واپس لیں', redoTitle: 'آخری تبدیلی دوبارہ کریں', browseTemplates: 'ٹیمپلیٹس دیکھیں',
            formatEyebrow: 'اچھی شروعات', formatTitle: 'آپ کیا بنا رہے ہیں؟', formatIntro: 'ایک انتخاب کریں، سائز، ترتیب اور انداز ہم خود موزوں رکھ دیں گے۔',
            useCases: { quote: ['اقتباس / شاعری', 'متوازن چوکور کارڈ'], social: ['سوشل پوسٹ', 'شیئر کے لیے چوکور ڈیزائن'], story: ['اسٹیٹس / اسٹوری', 'فون کے لیے لمبا ڈیزائن'], greeting: ['مبارکباد / سلام', 'عید، سالگرہ اور نیک خواہشات کے لیے چوکور کارڈ'], notice: ['اعلان / نوٹس', 'واضح سرخی والا لمبا کارڈ'], facebook: ['فیس بک پوسٹ', '1200 × 630 چوڑا ڈیزائن'] },
            useCaseApplied: '{name} کے لیے موزوں ترتیب لگ گئی۔',
            sample: 'نمونے کا متن لگائیں', clear: 'متن صاف کریں', sampleAdded: 'نمونے کا اردو متن لگ گیا۔', cleared: 'کارڈ کا متن صاف ہو گیا۔',
            shareImageOnly: 'تصویر بھیجیں', shareImageTitle: 'صرف تصویر کی فائل بھیجیں، کوئی لنک نہیں بنتا'
        }
    };
    function uiLocale() {
        try { if (window.WriteUrduLocale && typeof window.WriteUrduLocale.get === 'function') return window.WriteUrduLocale.get() === 'ur' ? 'ur' : 'en'; } catch (error) {}
        return document.documentElement.lang === 'ur' ? 'ur' : 'en';
    }
    function tu(key, values) {
        var value = UI_COPY[uiLocale()][key];
        if (value == null) value = UI_COPY.en[key];
        if (typeof value === 'string') Object.keys(values || {}).forEach(function (name) { value = value.split('{' + name + '}').join(values[name]); });
        return value;
    }
    function setText(node, value) { if (node && value != null && node.textContent !== value) node.textContent = value; }
    function localizeWorkspace() {
        if (!root) return;
        var stepCopy = tu('steps');
        root.querySelectorAll('button[data-card-step]').forEach(function (button) {
            var copy = stepCopy[button.dataset.cardStep]; if (!copy) return;
            var strong = button.querySelector('strong'), small = button.querySelector('small');
            if (strong) { setText(strong, copy[0]); setText(small, copy[1]); }
            else { var number = button.querySelector('span'); if (number && number.nextSibling) number.nextSibling.textContent = copy[0]; else if (!number) setText(button, copy[0]); }
        });
        setText(root.querySelector('.card-studio-mode-label'), tu('modeLabel'));
        setText(root.querySelector('[data-card-ui-mode="quick"]'), tu('quick'));
        setText(root.querySelector('[data-card-ui-mode="advanced"]'), tu('advanced'));
        setText(root.querySelector('.card-studio-history-actions .card-studio-action-group-label'), tu('groupHistory'));
        var groups = root.querySelectorAll('.card-studio-top-actions .card-studio-action-group');
        if (groups[1]) setText(groups[1].querySelector('.card-studio-action-group-label'), tu('groupWorkspace'));
        root.querySelectorAll('[data-card-ui-action="undo"]').forEach(function (button) { setText(button, tu('undo')); button.title = tu('undoTitle'); });
        root.querySelectorAll('[data-card-ui-action="redo"]').forEach(function (button) { setText(button, tu('redo')); button.title = tu('redoTitle'); });
        root.querySelectorAll('a.card-studio-button[href$="/urdu-templates"]').forEach(function (link) { setText(link, tu('browseTemplates')); });
        var intro = root.querySelector('.card-studio-step-intro');
        if (intro) { setText(intro.querySelector('.card-studio-eyebrow'), tu('formatEyebrow')); setText(intro.querySelector('h2'), tu('formatTitle')); setText(intro.querySelector('p'), tu('formatIntro')); }
        var useCaseCopy = tu('useCases');
        root.querySelectorAll('[data-card-use-case], [data-card-role-entry]').forEach(function (button) {
            var copy = useCaseCopy[button.dataset.cardUseCase || button.dataset.cardRoleEntry]; if (!copy) return;
            setText(button.querySelector('strong'), copy[0]); setText(button.querySelector('small'), copy[1]);
        });
        setText(root.querySelector('[data-card-content-action="sample"]'), tu('sample'));
        setText(root.querySelector('[data-card-content-action="clear"]'), tu('clear'));
    }
    var ui = { activeStep: 'content', mode: 'quick', selection: 'none', interactionMode: 'idle', capabilities: { isMobile: false, supportsNativeKeyboard: false } };

    function ensureV2CreationStyles() {
        if (document.querySelector('link[href$="css/v2-creation.css"]')) return;
        var stylesheet = document.createElement('link');
        stylesheet.rel = 'stylesheet';
        stylesheet.href = '/css/v2-creation.css';
        stylesheet.setAttribute('data-write-urdu-v2-creation', '');
        document.head.appendChild(stylesheet);
    }
    function clone(value) { try { return JSON.parse(JSON.stringify(value)); } catch (error) { return value; } }
    function commitEditing() { if (interaction && interaction.commit) interaction.commit(); }
    function announce(message) {
        var status = root.querySelector('[data-card-ui-status]');
        if (!status) return;
        status.textContent = message;
        window.setTimeout(function () { if (status.textContent === message) status.textContent = ''; }, 2600);
    }
    function syncAdvancedVisibility() {
        var advanced = ui.mode === 'advanced';
        root.dataset.cardUiMode = ui.mode;
        root.querySelectorAll('[data-card-advanced]').forEach(function (element) { element.hidden = !advanced; });
        root.querySelectorAll('[data-card-ui-mode]').forEach(function (button) {
            var selected = button.dataset.cardUiMode === ui.mode;
            button.classList.toggle('is-active', selected);
            button.setAttribute('aria-pressed', selected ? 'true' : 'false');
        });
    }
    function syncInteractionState(event) {
        var detail = event && event.detail ? event.detail : (app && app.getInteractionState ? app.getInteractionState() : {});
        ui.selection = detail.selectedObjectId || 'none';
        ui.interactionMode = detail.editingObjectId ? 'text-edit' : (ui.selection === 'none' ? 'idle' : 'canvas-edit');
        root.dataset.cardSelection = ui.selection;
        root.dataset.cardInteractionMode = ui.interactionMode;
    }
    function syncSteps() {
        root.dataset.cardActiveStep = ui.activeStep;
        root.querySelectorAll('button[data-card-step]').forEach(function (button) {
            var selected = button.dataset.cardStep === ui.activeStep;
            button.classList.toggle('is-active', selected);
            if (selected) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current');
        });
        root.querySelectorAll('[data-card-step-panel]').forEach(function (panel) { panel.hidden = panel.dataset.cardStep !== ui.activeStep; });
        syncAdvancedVisibility();
        var activeUseCase = app && app.getState && app.getState().useCase;
        root.querySelectorAll('[data-card-use-case]').forEach(function (button) {
            var selected = Boolean(activeUseCase) && button.dataset.cardUseCase === activeUseCase;
            button.classList.toggle('is-selected', selected);
            button.setAttribute('aria-pressed', selected ? 'true' : 'false');
        });
    }
    // A step tap takes the person to that step: scroll its first visible panel into view and focus its
    // first control, so on phones the step bar actually reaches the text box (WU-UXR-002 Slice E, CARD-UX-001).
    function revealStep(step) {
        var panel = Array.prototype.find.call(root.querySelectorAll('[data-card-step-panel][data-card-step="' + step + '"]'), function (node) {
            return !node.hidden && node.getClientRects().length > 0;
        });
        if (!panel) return;
        var reduce = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (panel.scrollIntoView) panel.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
        var target = panel.querySelector('[data-card-step-focus]') || Array.prototype.find.call(panel.querySelectorAll('textarea, input, select, button, a[href]'), function (node) {
            return !node.disabled && node.getClientRects().length > 0;
        });
        if (target && target.focus) target.focus({ preventScroll: true });
    }
    function setStep(step) {
        if (steps.indexOf(step) === -1) return;
        commitEditing();
        if (step !== 'content' && app && app.getState && !String(app.getState().text.value || '').trim()) {
            ui.activeStep = 'content'; syncSteps(); announce(tu('needText'));
            revealStep('content'); return;
        }
        ui.activeStep = step; syncSteps(); announce(tu('stepAnnounce', { step: tu('steps')[step][0] }));
        revealStep(step);
    }
    function setMode(mode) {
        if (mode !== 'quick' && mode !== 'advanced') return;
        commitEditing(); ui.mode = mode; syncAdvancedVisibility();
        announce(mode === 'quick' ? tu('quickOn') : tu('advancedOn'));
    }
    function selectUseCase(event) {
        var button = event.currentTarget;
        var useCase = button.dataset.cardUseCase;
        var preset = useCases[useCase];
        if (!preset) return;
        commitEditing();
        var before = clone(app.getState());
        var next = clone(app.getState());
        next = core.applyTemplate(next, preset.template);
        // The person's own photo stays when they pick what they are making (WU-UXR-002 Slice G, CARD-UX-019).
        if (core.keepUserPhoto) next = core.keepUserPhoto(before, next);
        next = core.applyPreset(next, preset.preset);
        next.useCase = useCase;
        if (preset.font) next.text.fontFamily = preset.font;
        if (preset.emphasis) next.text.emphasis = preset.emphasis;
        app.replaceState(next);
        if (interaction && interaction.recordHistory) interaction.recordHistory(before);
        // Greeting starts on a designer background, unless the person has put in their own photo.
        var ownPhoto = before.background && before.background.type === 'image' && !before.background.libraryId;
        var backgrounds = window.WriteUrduCardStudioBackgroundLibrary;
        if (preset.backgroundId && !ownPhoto && backgrounds && typeof backgrounds.applyById === 'function') backgrounds.applyById(preset.backgroundId);
        root.querySelectorAll('[data-card-use-case]').forEach(function (item) {
            var selected = item.dataset.cardUseCase === useCase;
            item.classList.toggle('is-selected', selected);
            item.setAttribute('aria-pressed', selected ? 'true' : 'false');
        });
        if (app.syncControls) app.syncControls();
        if (app.requestRender) app.requestRender();
        announce(tu('useCaseApplied', { name: button.querySelector('strong').textContent }));
    }
    function updateHistoryButtons() {
        if (!interaction || !interaction.getHistoryState) return;
        var history = interaction.getHistoryState();
        root.querySelectorAll('[data-card-ui-action="undo"]').forEach(function (button) { button.disabled = !history.canUndo; });
        root.querySelectorAll('[data-card-ui-action="redo"]').forEach(function (button) { button.disabled = !history.canRedo; });
    }
    function contentAction(event) {
        var action = event.currentTarget.dataset.cardContentAction;
        if (action === 'sample') {
            var samples = core.SAMPLE_TEXTS || {};
            var current = app.getState && app.getState();
            app.updateObjectText('text', samples[current && current.useCase] || samples.default);
        }
        if (action === 'clear') app.updateObjectText('text', '');
        if (app.syncControls) app.syncControls();
        if (app.scheduleSave) app.scheduleSave();
        announce(action === 'sample' ? tu('sampleAdded') : tu('cleared'));
    }

    function ownImageShareLabels() {
        root.querySelectorAll('[data-card-action="share"]').forEach(function (button) {
            button.removeAttribute('data-card-i18n');
            button.removeAttribute('data-wu-i18n-control');
            if (String(button.textContent || '').trim() !== tu('shareImageOnly')) button.textContent = tu('shareImageOnly');
            button.title = tu('shareImageTitle');
        });
    }

    function ensureFacebookEntry() {
        var group = root.querySelector('[data-card-use-cases]');
        if (!group) return;
        var entry = group.querySelector('[data-card-role-entry="facebook"]');
        if (!entry) {
            entry = document.createElement('a');
            entry.className = 'card-studio-use-case';
            entry.href = '/urdu-card-studio?role=facebook';
            entry.setAttribute('data-card-role-entry', 'facebook');
            entry.innerHTML = '<strong>Facebook post</strong><small>1200 × 630 wide layout</small>';
            group.appendChild(entry);
        }
        if (role === 'facebook') {
            entry.classList.add('is-selected');
            entry.setAttribute('aria-current', 'page');
            root.querySelectorAll('[data-card-use-case]').forEach(function (item) { item.hidden = true; });
        }
    }
    function applyFacebookPresentation() {
        if (role !== 'facebook') return;
        document.body.classList.remove('social-maker-embedded');
        document.body.classList.add('card-facebook-role');
        var socialBadge = root.querySelector('.card-studio-social-badge');
        if (socialBadge) socialBadge.hidden = true;
        root.dataset.cardRoleMode = 'facebook';
        ensureFacebookEntry();
        var preset = root.querySelector('#cardPreset');
        if (preset) { preset.disabled = true; preset.setAttribute('aria-label', 'Facebook post size: 1200 by 630 pixels'); }
        var socialHelp = root.querySelector('.social-maker-controls .card-studio-help:last-child');
        if (socialHelp) socialHelp.textContent = 'Write Urdu does not post to Facebook. Download the image and upload it manually from your device.';
        var intro = root.querySelector('[data-card-use-cases]');
        if (intro) intro.setAttribute('aria-label', 'Facebook post role');
    }
    function enforceFacebookRole() {
        if (role !== 'facebook' || roleEnforcing || !app || !core || !social) return;
        applyFacebookPresentation();
        var current = app.getState();
        if (current && current.presetId === 'facebook' && current.socialMode === 'facebook') return;
        roleEnforcing = true;
        var value = current && current.text ? String(current.text.value || '') : '';
        var incoming = value && value !== core.DEFAULT_TEXT ? value : null;
        var next = social.applyDefaults(core, current || core.createDefaultCardProject(''), 'facebook', incoming);
        app.replaceState(next, { save: false });
        if (app.scheduleSave) app.scheduleSave();
        if (app.requestRender) app.requestRender();
        window.setTimeout(function () { roleEnforcing = false; }, 0);
    }

    function bind() {
        root.querySelectorAll('button[data-card-step]').forEach(function (button) { button.addEventListener('click', function () { setStep(button.dataset.cardStep); }); });
        root.querySelectorAll('[data-card-ui-mode]').forEach(function (button) { button.addEventListener('click', function () { setMode(button.dataset.cardUiMode); }); });
        root.querySelectorAll('.card-studio-skip').forEach(function (link) { link.addEventListener('click', function (event) { event.preventDefault(); setStep('content'); }); });
        root.querySelectorAll('[data-card-use-case]').forEach(function (button) { button.addEventListener('click', selectUseCase); });
        root.querySelectorAll('[data-card-content-action]').forEach(function (button) { button.addEventListener('click', contentAction); });
        root.querySelectorAll('[data-card-ui-action]').forEach(function (button) {
            button.addEventListener('click', function () {
                if (!interaction) return;
                commitEditing();
                if (button.dataset.cardUiAction === 'undo' && interaction.undo) interaction.undo();
                if (button.dataset.cardUiAction === 'redo' && interaction.redo) interaction.redo();
                updateHistoryButtons();
            });
        });
        document.addEventListener('write-urdu:locale-change', function () { syncSteps(); applyFacebookPresentation(); ownImageShareLabels(); localizeWorkspace(); });
        document.addEventListener('write-urdu:card-interaction-state', syncInteractionState);
        // Panels mounted after start-up (the background collection) must follow the active step too (CARD-UX-009).
        document.addEventListener('write-urdu:card-studio-panel-mounted', syncSteps);
        if (role === 'facebook') document.addEventListener('write-urdu:card-rendered', enforceFacebookRole);
        syncInteractionState(); syncSteps(); updateHistoryButtons(); ownImageShareLabels(); localizeWorkspace();
    }
    function start() {
        ensureV2CreationStyles();
        root = document.querySelector('[data-card-studio]');
        app = window.WriteUrduCardStudioApp;
        core = window.WriteUrduCardStudio;
        social = window.WriteUrduSocialMaker;
        interaction = window.WriteUrduCardStudioInteractionApi;
        role = new URLSearchParams(window.location.search || '').get('role') || '';
        if (!root || !app || !core) return;
        root.dataset.v2CreationWorkspace = 'card-studio';
        ensureFacebookEntry();
        bind();
        ui.capabilities.isMobile = Boolean(window.matchMedia && window.matchMedia('(max-width: 900px)').matches);
        ui.capabilities.supportsNativeKeyboard = Boolean(root.querySelector('[data-card-canvas-editor]'));
        applyFacebookPresentation();
        enforceFacebookRole();
        window.setTimeout(enforceFacebookRole, 180);
        window.WriteUrduCardStudioUi = { getState: function () { return clone(ui); }, setStep: setStep, setMode: setMode, refresh: syncSteps, getRole: function () { return role; } };
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
}());

/* Load the public publishing layer only after the Card Studio application and
   guided UI are available. Keeping this separate protects the mature canvas
   renderer and existing download/image-share behavior from the networked
   publication feature. */
(function () {
    'use strict';
    function loadPublishLayer() {
        if (!window.WriteUrduCardStudioApp || document.querySelector('script[data-write-urdu-share-publish]')) return;
        var script = document.createElement('script');
        script.src = '/js/card-studio-publish.js';
        script.defer = true;
        script.setAttribute('data-write-urdu-share-publish', '');
        // The shared link helper (WhatsApp/Facebook routes, WU-UXR-002 Slice H) loads first;
        // publishing still works if it fails, the dialog then shows only Copy link.
        if (window.WriteUrduSharePublishCore || document.querySelector('script[data-wu-share-publish-core]')) { document.body.appendChild(script); return; }
        var core = document.createElement('script');
        core.src = '/js/share-publish-core.js';
        core.setAttribute('data-wu-share-publish-core', '');
        core.onload = core.onerror = function () { document.body.appendChild(script); };
        document.body.appendChild(core);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { window.setTimeout(loadPublishLayer, 0); });
    else window.setTimeout(loadPublishLayer, 0);
}());

/* Voice typing and passage conversion load once Card Studio is ready, not before it (WU-UXR-002 Slice P1,
   CARD-UX-029): on a slow phone the editor becomes usable sooner, and both features appear a moment later.
   Order matters: the voice core, then the shared input layer, then the writer voice controls. */
(function () {
    'use strict';
    var LATE_SCRIPTS = ['/js/batch-transliteration.js', '/js/voice-input-core.js', '/js/unified-urdu-input.js', '/js/writer-voice-input.js'];
    function loadInOrder(index) {
        if (index >= LATE_SCRIPTS.length) return;
        var src = LATE_SCRIPTS[index];
        if (document.querySelector('script[src="' + src + '"], script[src="' + src.slice(1) + '"]')) { loadInOrder(index + 1); return; }
        var script = document.createElement('script');
        script.src = src;
        script.async = false;
        script.setAttribute('data-card-studio-late', '');
        script.onload = script.onerror = function () { loadInOrder(index + 1); };
        document.body.appendChild(script);
    }
    function start() {
        if (!window.WriteUrduCardStudioApp) return;
        window.setTimeout(function () { loadInOrder(0); }, 0);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
}());
