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
            shareImageOnly: 'Send picture', shareImageTitle: 'Send the picture file — no link is created',
            more: 'More', moreClose: 'Close', moreTitle: 'More card actions', finishLabel: 'Finish your card'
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
            shareImageOnly: 'تصویر بھیجیں', shareImageTitle: 'صرف تصویر کی فائل بھیجیں، کوئی لنک نہیں بنتا',
            more: 'مزید', moreClose: 'بند کریں', moreTitle: 'کارڈ کے مزید اختیارات', finishLabel: 'کارڈ مکمل کریں'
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
        // Phone shortcuts to the same starting points, under the Content text box (WU-UXR-002, Slice O follow-up).
        var shortcuts = root.querySelector('[data-card-use-case-shortcuts]');
        if (shortcuts) {
            setText(shortcuts.querySelector('[data-card-use-case-shortcuts-label]'), tu('formatTitle'));
            shortcuts.setAttribute('aria-label', tu('formatTitle'));
            shortcuts.querySelectorAll('[data-card-use-case-shortcut]').forEach(function (button) {
                var copy = useCaseCopy[button.dataset.cardUseCaseShortcut]; if (copy) setText(button, copy[0]);
            });
        }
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
        markUseCase(app && app.getState && app.getState().useCase);
    }
    // Slice O: the site header stays at the top on phones, so the card preview sticks just below it. Measured
    // before each step scroll too, because the header is built after start-up.
    function syncPhoneStickyTop() {
        var header = document.querySelector('.wu-site-header');
        var position = header ? window.getComputedStyle(header).position : '';
        var top = header && (position === 'sticky' || position === 'fixed') ? Math.round(header.getBoundingClientRect().height) : 0;
        root.style.setProperty('--card-sticky-top', top + 'px');
    }
    // A step tap takes the person to that step: scroll its first visible panel into view and focus its
    // first control, so on phones the step bar actually reaches the text box (WU-UXR-002 Slice E, CARD-UX-001).
    // The phone starting-point row sits right above the text box. The voice and input-mode controls are moved in
    // front of the text box at start-up, so the row is re-seated after them; landing on the text box then shows the
    // row in the gap under the card.
    function seatUseCaseShortcuts() {
        var row = root.querySelector('[data-card-use-case-shortcuts]');
        var field = root.querySelector('#cardText');
        if (row && field && field.parentNode && field.previousElementSibling !== row) field.parentNode.insertBefore(row, field);
    }
    function revealStep(step) {
        var panel = Array.prototype.find.call(root.querySelectorAll('[data-card-step-panel][data-card-step="' + step + '"]'), function (node) {
            return !node.hidden && node.getClientRects().length > 0;
        });
        if (!panel) return;
        var reduce = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        // On phones (Slice O) Content lands on the text box itself, just below the card preview.
        if (root.hasAttribute('data-card-phone-layout')) syncPhoneStickyTop();
        if (step === 'content') seatUseCaseShortcuts();
        var field = step === 'content' && root.hasAttribute('data-card-phone-layout') ? root.querySelector('#cardText') : null;
        var scrollTarget = field && field.getClientRects().length ? field : panel;
        if (scrollTarget.scrollIntoView) scrollTarget.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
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
    // The Format tiles and their phone shortcuts show the same selected starting point.
    function markUseCase(useCase) {
        root.querySelectorAll('[data-card-use-case], [data-card-use-case-shortcut]').forEach(function (item) {
            var selected = Boolean(useCase) && (item.dataset.cardUseCase || item.dataset.cardUseCaseShortcut) === useCase;
            item.classList.toggle('is-selected', selected);
            item.setAttribute('aria-pressed', selected ? 'true' : 'false');
        });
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
        markUseCase(useCase);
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

    // WU-UXR-002 Slice O, Card Studio on phones (CARD-UX-001, 008). D-UX2-1 approved for phones only on
    // 2026-12-25: the text box sat about 2,100 px down, below the size switcher, a 550 px toolbar and the card.
    // On phones the toolbar becomes a finish row fixed at the bottom (Download, Publish & Share, More), the
    // size switcher moves into the Format step, and CSS keeps a compact card preview in view at the top.
    // Whole containers move, never copies, so every button keeps its handlers and data-* hooks. Tablets,
    // computers and the Instagram/WhatsApp makers keep their layout.
    function setupPhoneHierarchy() {
        if (typeof window.matchMedia !== 'function') return;
        if (root.dataset.cardSocialMode && root.dataset.cardSocialMode !== 'facebook') return;
        var phone = window.matchMedia('(max-width: 767px)');
        var actions = root.querySelector('.card-studio-top-actions');
        var topbar = root.querySelector('.card-studio-topbar');
        if (!actions || !topbar) return;
        if (!actions.id) actions.id = 'cardStudioMoreActions';
        var row = null;
        var toggle = null;
        // "Back to your writing" is the way home for text that came from a writer, so on phones it stays in
        // view at the top instead of going under More.
        var back = root.querySelector('[data-card-action="back"]');
        var backHome = back ? back.parentNode : null;
        var backNext = back ? back.nextSibling : null;
        function setOpen(open) {
            if (!row) return;
            if (open) row.setAttribute('data-card-more-open', 'true'); else row.removeAttribute('data-card-more-open');
            toggle.setAttribute('aria-expanded', String(Boolean(open)));
            toggle.textContent = open ? tu('moreClose') : tu('more');
        }
        function ensureRow() {
            if (row) return row;
            row = document.createElement('div');
            row.className = 'card-studio-finish-row';
            row.setAttribute('data-card-finish-row', '');
            row.setAttribute('role', 'region');
            toggle = document.createElement('button');
            toggle.type = 'button';
            toggle.className = 'card-studio-button card-studio-more-toggle';
            toggle.setAttribute('data-card-more-toggle', '');
            toggle.setAttribute('aria-controls', actions.id);
            toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
            row.appendChild(toggle);
            // Any action chosen under More closes the sheet; Download and Publish & Share stay in the row.
            actions.addEventListener('click', function (event) {
                if (!row.hasAttribute('data-card-more-open') || !phone.matches) return;
                if (event.target.closest && event.target.closest('button, a[href]')) window.setTimeout(function () { setOpen(false); }, 0);
            });
            document.addEventListener('keydown', function (event) {
                if (event.key === 'Escape' && row.hasAttribute('data-card-more-open')) { setOpen(false); toggle.focus(); }
            });
            document.addEventListener('click', function (event) {
                if (row.hasAttribute('data-card-more-open') && !row.contains(event.target)) setOpen(false);
            }, true);
            return row;
        }
        function localize() {
            if (!row) return;
            row.setAttribute('aria-label', tu('finishLabel'));
            toggle.title = tu('moreTitle');
            setOpen(row.hasAttribute('data-card-more-open'));
        }
        function formatPanel() {
            return root.querySelector('[data-card-step-panel][data-card-step="format"]');
        }
        function placeFormats() {
            var formats = root.querySelector('[data-create-format-continuity]');
            var panel = formatPanel();
            if (!formats) return;
            if (phone.matches) {
                if (panel && formats.parentNode !== panel) panel.insertBefore(formats, panel.firstChild);
            } else if (formats.parentNode !== root) {
                root.insertBefore(formats, topbar);
            }
        }
        var syncStickyTop = syncPhoneStickyTop;
        function apply() {
            if (phone.matches) {
                syncStickyTop();
                ensureRow();
                if (actions.parentNode !== row) row.insertBefore(actions, toggle);
                if (row.parentNode !== root) root.appendChild(row);
                root.setAttribute('data-card-phone-layout', 'true');
                if (back && back.parentNode !== topbar) topbar.appendChild(back);
                localize();
            } else {
                if (row) { setOpen(false); row.remove(); }
                if (actions.parentNode !== topbar) topbar.appendChild(actions);
                if (back && backHome && back.parentNode !== backHome) backHome.insertBefore(back, backNext && backNext.parentNode === backHome ? backNext : null);
                root.removeAttribute('data-card-phone-layout');
                syncTyping();
            }
            placeFormats();
        }
        // While the on-screen keyboard is open over a field in the controls, the card shrinks and the bottom
        // bars step aside (CSS). Closing the keyboard brings them back even if the field keeps focus, as it
        // does after the Android back button.
        function isTypingField(node) {
            return Boolean(node && node.closest && node.closest('.card-studio-panel') && node.matches('textarea, input:not([type]), input[type="text"], input[type="search"], input[type="url"], input[type="number"], [contenteditable="true"]'));
        }
        function syncTyping() {
            var viewport = window.visualViewport;
            var keyboardOpen = Boolean(viewport && window.innerHeight - viewport.height > 150);
            if (phone.matches && keyboardOpen && isTypingField(document.activeElement)) {
                if (!root.hasAttribute('data-card-phone-typing')) { root.setAttribute('data-card-phone-typing', 'true'); setOpen(false); }
            } else {
                root.removeAttribute('data-card-phone-typing');
            }
        }
        root.addEventListener('focusin', function () { window.setTimeout(syncTyping, 0); });
        root.addEventListener('focusout', function () { window.setTimeout(syncTyping, 0); });
        if (window.visualViewport) window.visualViewport.addEventListener('resize', syncTyping);
        // The site header is built after start-up, so measure again on load, resize and (once a frame) on scroll.
        var stickyQueued = false;
        function queueStickyTop() {
            if (!phone.matches || stickyQueued) return;
            stickyQueued = true;
            window.requestAnimationFrame(function () { stickyQueued = false; syncStickyTop(); });
        }
        window.addEventListener('resize', queueStickyTop);
        window.addEventListener('load', queueStickyTop);
        window.addEventListener('load', seatUseCaseShortcuts);
        window.addEventListener('scroll', queueStickyTop, { passive: true });
        apply();
        if (typeof phone.addEventListener === 'function') phone.addEventListener('change', apply);
        else if (typeof phone.addListener === 'function') phone.addListener(apply);
        document.addEventListener('write-urdu:locale-change', localize);
        // The size switcher is added after start-up, at the top of the studio.
        if (typeof MutationObserver === 'function') {
            var observer = new MutationObserver(function () { if (phone.matches) placeFormats(); });
            observer.observe(root, { childList: true });
            window.setTimeout(function () { observer.disconnect(); }, 15000);
        }
    }

    function bind() {
        root.querySelectorAll('button[data-card-step]').forEach(function (button) { button.addEventListener('click', function () { setStep(button.dataset.cardStep); }); });
        root.querySelectorAll('[data-card-ui-mode]').forEach(function (button) { button.addEventListener('click', function () { setMode(button.dataset.cardUiMode); }); });
        root.querySelectorAll('.card-studio-skip').forEach(function (link) { link.addEventListener('click', function (event) { event.preventDefault(); setStep('content'); }); });
        root.querySelectorAll('[data-card-use-case]').forEach(function (button) { button.addEventListener('click', selectUseCase); });
        // A shortcut presses the real tile, so presets, undo and the template_used count stay in one place.
        root.querySelectorAll('[data-card-use-case-shortcut]').forEach(function (button) {
            button.addEventListener('click', function () {
                var tile = root.querySelector('[data-card-use-case="' + button.dataset.cardUseCaseShortcut + '"]');
                if (tile) tile.click();
            });
        });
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
        setupPhoneHierarchy();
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
