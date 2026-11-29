(function (rootWindow, factory) {
    'use strict';
    var registry = rootWindow && rootWindow.WriteUrduCardBackgroundRegistry;
    if (!registry && typeof require === 'function') registry = require('./card-background-registry.js');
    var api = factory(registry);
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (rootWindow) {
        rootWindow.WriteUrduCardStudioBackgroundLibrary = api;
        api.mount(rootWindow);
    }
}(typeof window !== 'undefined' ? window : null, function (registry) {
    'use strict';
    if (!registry) throw new Error('Card background registry unavailable');
    var backgrounds = registry.backgrounds;
    var categories = registry.categories;
    var filterBackgrounds = registry.filterBackgrounds;

    function mount(window) {
        var document = window.document;
        var path = (window.location.pathname || '').replace(/\/+$/, '').replace(/\.html$/, '');
        var allowedPaths = ['/urdu-card-studio', '/urdu/urdu-card-studio', '/urdu-whatsapp-status-maker', '/urdu-instagram-post-maker'];
        if (allowedPaths.indexOf(path) === -1) return false;

        var root = document.querySelector('[data-card-studio]');
        if (!root) return false;

    function isUrdu() {
        return document.documentElement.lang === 'ur';
    }

    function text(en, ur) {
        return isUrdu() ? ur : en;
    }

    function dispatchField(field, value) {
        var element = root.querySelector('[data-card-field="' + field + '"]');
        if (!element) return;
        element.value = String(value);
        element.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // The credit line follows the design: its colour, a Nastaliq face when the text is Nastaliq, and a readable size.
    // Registry entries carry no separate credit colour, so use the text colour at 85% (hex alpha d9) as a fallback.
    function restyleAttribution(background) {
        var app = window.WriteUrduCardStudioApp;
        if (!app || typeof app.updateAttribution !== 'function' || typeof app.getState !== 'function') return;
        var color = background.attributionColor || (/^#[0-9a-f]{6}$/i.test(background.textColor || '') ? background.textColor + 'd9' : background.textColor);
        var patch = { minFontSizeRatio: 0.5 };
        if (color) patch.color = color;
        if (app.getState().text.fontFamily === 'Noto Nastaliq Urdu') patch.fontFamily = 'Noto Nastaliq Urdu';
        app.updateAttribution(patch, { save: false });
    }

    function announce(message, isError) {
        var status = root.querySelector('[data-card-status]');
        if (!status) return;
        status.textContent = message;
        status.setAttribute('role', isError ? 'alert' : 'status');
    }

    function setPressed(selectedId) {
        root.querySelectorAll('[data-card-built-in-background]').forEach(function (button) {
            button.setAttribute('aria-pressed', button.dataset.cardBuiltInBackground === selectedId ? 'true' : 'false');
        });
    }

    function rasterizeBackground(blob, background) {
        return new Promise(function (resolve, reject) {
            var sourceUrl = URL.createObjectURL(blob);
            var image = new Image();
            image.onload = function () {
                URL.revokeObjectURL(sourceUrl);
                var canvas = document.createElement('canvas');
                canvas.width = 1080;
                canvas.height = 1350;
                var context = canvas.getContext('2d');
                if (!context) {
                    reject(new Error('Canvas unavailable'));
                    return;
                }
                context.drawImage(image, 0, 0, canvas.width, canvas.height);
                canvas.toBlob(function (rendered) {
                    if (!rendered) {
                        reject(new Error('Background rendering failed'));
                        return;
                    }
                    var mime = rendered.type === 'image/webp' ? 'image/webp' : 'image/png';
                    var extension = mime === 'image/webp' ? 'webp' : 'png';
                    resolve(new File([rendered], background.id + '.' + extension, { type: mime }));
                }, 'image/webp', 0.92);
            };
            image.onerror = function () {
                URL.revokeObjectURL(sourceUrl);
                reject(new Error('Background image failed to load'));
            };
            image.src = sourceUrl;
        });
    }

    var NASTALIQ_LINE_HEIGHT = 1.8;

    function fontChosenByWriter() {
        var select = root.querySelector('[data-card-field="text.fontFamily"]');
        return Boolean(select && select.dataset.wuWriterChosen === 'true');
    }

    function trackWriterFontChoice() {
        var select = root.querySelector('[data-card-field="text.fontFamily"]');
        if (!select || select.dataset.wuWriterChoiceTracked) return;
        select.dataset.wuWriterChoiceTracked = 'true';
        select.addEventListener('change', function (event) { if (event.isTrusted) select.dataset.wuWriterChosen = 'true'; });
    }

    // Options for the apply that applyById is starting (one-shot), e.g. { onlyIf } (WU-UXR-002 Slice M).
    var nextApplyOptions = null;
    function applyBackground(background, button) {
        var options = nextApplyOptions; nextApplyOptions = null;
        var input = document.getElementById('cardImage');
        if (!input || typeof window.fetch !== 'function' || typeof window.DataTransfer !== 'function') {
            announce(text('This browser cannot apply a ready-made background. You can still upload your own image.', 'یہ براؤزر تیار شدہ پس منظر نہیں لگا سکتا۔ آپ اپنی تصویر اب بھی اپ لوڈ کر سکتے ہیں۔'), true);
            return Promise.resolve({ ok: false, reason: 'browser-unsupported', background: background });
        }

        var originalLabel = button && button.querySelector('[data-card-background-label]');
        if (button) {
            button.disabled = true;
            button.setAttribute('aria-busy', 'true');
        }
        if (originalLabel) originalLabel.textContent = text('Loading…', 'لوڈ ہو رہا ہے…');
        announce(text('Loading designer background…', 'خوبصورت پس منظر لوڈ ہو رہا ہے…'));

        return fetch(background.src, { cache: 'force-cache', credentials: 'same-origin' })
            .then(function (response) {
                if (!response.ok) throw new Error('Background request failed');
                return response.blob();
            })
            .then(function (blob) {
                return rasterizeBackground(blob, background);
            })
            .then(function (file) {
                // A default applied in the background must not land on a card the person changed meanwhile
                // (WU-UXR-002 Slice M): the caller re-checks after the image has loaded, before anything changes.
                if (options && typeof options.onlyIf === 'function' && !options.onlyIf()) return { ok: false, reason: 'superseded', background: background };
                var transfer = new DataTransfer();
                transfer.items.add(file);
                input.files = transfer.files;

                // The whole apply is one undo step; Card Studio closes the batch once the image has loaded
                // (WU-UXR-002 Slice G, CARD-UX-018).
                var historyApp = window.WriteUrduCardStudioApp;
                if (historyApp && typeof historyApp.beginHistoryBatch === 'function') {
                    historyApp.beginHistoryBatch();
                    input.dataset.wuHistoryBatch = '1';
                }

                dispatchField('background.fit', 'cover');
                dispatchField('background.positionX', 0.5);
                dispatchField('background.positionY', 0.5);
                dispatchField('background.overlayColor', background.overlayColor);
                dispatchField('background.overlayOpacity', background.overlayOpacity);
                dispatchField('text.color', background.textColor);
                // Poetry designs read as poetry in Nastaliq; keep a font the
                // writer picked themselves.
                if (background.category === 'poetry' && !fontChosenByWriter()) {
                    dispatchField('text.fontFamily', 'Noto Nastaliq Urdu');
                    // Nastaliq needs the taller line spacing the built-in Nastaliq styles use.
                    // Compare with Card Studio's state; the range input is not
                    // kept in sync on every maker page.
                    var app = window.WriteUrduCardStudioApp;
                    var current = app && typeof app.getState === 'function' ? Number(app.getState().text.lineHeight) : NaN;
                    if (!(current >= NASTALIQ_LINE_HEIGHT)) {
                        // Some range inputs have no step, which would round 1.8 to 2.
                        if (app && typeof app.updateTextStyle === 'function') app.updateTextStyle({ lineHeight: NASTALIQ_LINE_HEIGHT });
                        else dispatchField('text.lineHeight', NASTALIQ_LINE_HEIGHT);
                    }
                }

                restyleAttribution(background);
                // Card Studio reads this once to keep untouched text inside the
                // artwork-free area of the designer background.
                input.dataset.wuBackgroundSafeArea = JSON.stringify(background.safeArea || {});
                input.dataset.wuBackgroundLibraryId = background.id;
                input.dispatchEvent(new Event('change', { bubbles: true }));
                setPressed(background.id);
                announce(text('Designer background applied. Your text is still fully editable.', 'خوبصورت پس منظر لگا دیا گیا ہے۔ آپ کا متن اب بھی مکمل طور پر قابلِ ترمیم ہے۔'));
                return { ok: true, reason: null, background: background };
            })
            .catch(function () {
                // Never leave an undo batch open if the apply stopped before the image arrived.
                if (input.dataset.wuHistoryBatch === '1') {
                    delete input.dataset.wuHistoryBatch;
                    var historyApp = window.WriteUrduCardStudioApp;
                    if (historyApp && typeof historyApp.endHistoryBatch === 'function') historyApp.endHistoryBatch();
                }
                announce(text('This background could not be loaded. Please try again.', 'یہ پس منظر لوڈ نہیں ہو سکا۔ دوبارہ کوشش کریں۔'), true);
                return { ok: false, reason: 'background-load-failed', background: background };
            })
            .finally(function () {
                if (button) {
                    button.disabled = false;
                    button.removeAttribute('aria-busy');
                }
                if (originalLabel) originalLabel.textContent = isUrdu() ? background.nameUr : background.name;
            });
    }

    // Optional second argument: { onlyIf: function } (WU-UXR-002 Slice M).
    function applyById(backgroundId) {
        var options = arguments[1] || null;
        var background = registry.getBackgroundById(backgroundId);
        if (!background) {
            announce(text('That background is no longer available. Your text is ready to edit.', 'یہ پس منظر اب دستیاب نہیں۔ آپ کا متن ترمیم کے لیے تیار ہے۔'), true);
            return Promise.resolve({ ok: false, reason: 'invalid-background', background: null });
        }
        var button = root.querySelector('[data-card-built-in-background="' + background.id + '"]');
        nextApplyOptions = options;
        return applyBackground(background, button);
    }

    function injectStyles() {
        if (document.getElementById('cardStudioBackgroundLibraryStyles')) return;
        var style = document.createElement('style');
        style.id = 'cardStudioBackgroundLibraryStyles';
        style.textContent = [
            '.card-studio-background-library{margin:0 0 18px;padding:16px;border:1px solid rgba(18,68,50,.18);border-radius:16px;background:linear-gradient(180deg,rgba(239,249,244,.96),rgba(248,251,249,.96));box-shadow:0 5px 18px rgba(22,51,42,.06);min-width:0}',
            '.card-studio-background-library-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:11px}',
            '.card-studio-background-library-title{margin:0;font-size:1rem;color:#173e31}',
            '.card-studio-background-library-help{margin:4px 0 0;font-size:.8rem;line-height:1.45;color:#526b60}',
            '.card-studio-background-library-badge{flex:0 0 auto;padding:5px 9px;border-radius:999px;background:#dff3e7;color:#1f6848;font-size:.7rem;font-weight:800}',
            '.card-studio-background-filters{display:flex;gap:6px;overflow-x:auto;padding:1px 1px 9px;scrollbar-width:thin}',
            '.card-studio-background-filter{appearance:none;flex:0 0 auto;border:1px solid rgba(45,113,83,.2);border-radius:999px;background:#fff;color:#36594a;padding:6px 9px;font:inherit;font-size:.72rem;font-weight:700;cursor:pointer}',
            '.card-studio-background-filter[aria-pressed="true"]{background:#1f704f;color:#fff;border-color:#1f704f}',
            '.card-studio-background-filter:focus-visible{outline:3px solid rgba(45,113,83,.24);outline-offset:2px}',
            '.card-studio-background-library-grid{display:grid;grid-template-rows:repeat(2,minmax(0,auto));grid-auto-flow:column;grid-auto-columns:minmax(132px,158px);gap:10px;overflow-x:auto;overscroll-behavior-inline:contain;padding:2px 2px 10px;scrollbar-width:thin}',
            '.card-studio-background-option{appearance:none;padding:0;overflow:hidden;border:2px solid transparent;border-radius:13px;background:#fff;box-shadow:0 3px 12px rgba(22,51,42,.09);cursor:pointer;text-align:start;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}',
            '.card-studio-background-option:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(22,51,42,.13)}',
            '.card-studio-background-option:focus-visible{outline:3px solid rgba(45,113,83,.28);outline-offset:2px}',
            '.card-studio-background-option[aria-pressed="true"]{border-color:#2d7153;box-shadow:0 0 0 2px rgba(45,113,83,.12)}',
            '.card-studio-background-option[disabled]{cursor:wait;opacity:.72}',
            '.card-studio-background-option img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;background:#edf2ef}',
            '.card-studio-background-option span{display:block;padding:8px 9px 9px;font-size:.78rem;font-weight:700;color:#243b32;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
            '.card-studio-background-option[hidden]{display:none}',
            '[dir="rtl"] .card-studio-background-option{text-align:right}',
            '@media (max-width:640px){.card-studio-background-library{padding:12px}.card-studio-background-library-grid{grid-auto-columns:132px;gap:8px}}'
        ].join('');
        document.head.appendChild(style);
    }

    function renderLibrary() {
        if (root.querySelector('[data-card-built-in-library]')) return;
        var templateGrid = root.querySelector('[data-card-templates]');
        var templateSection = templateGrid && templateGrid.closest('section');
        if (!templateSection || !templateSection.parentNode) return;

        injectStyles();

        var library = document.createElement('section');
        library.className = 'card-studio-background-library';
        library.dataset.cardBuiltInLibrary = 'true';
        library.dataset.cardStep = 'format';
        library.setAttribute('data-card-step-panel', '');
        library.setAttribute('aria-labelledby', 'cardStudioBackgroundLibraryTitle');

        var header = document.createElement('div');
        header.className = 'card-studio-background-library-head';

        var headingWrap = document.createElement('div');
        var title = document.createElement('h3');
        title.className = 'card-studio-background-library-title';
        title.id = 'cardStudioBackgroundLibraryTitle';
        title.textContent = text('Urdu background collection', 'اردو پس منظر مجموعہ');
        var help = document.createElement('p');
        help.className = 'card-studio-background-library-help';
        help.textContent = text('Choose a polished Urdu-friendly background, then refine text and layout in Style.', 'اردو متن کے لیے تیار خوبصورت پس منظر منتخب کریں، پھر Style میں متن اور ترتیب بہتر کریں۔');
        headingWrap.appendChild(title);
        headingWrap.appendChild(help);

        var badge = document.createElement('span');
        badge.className = 'card-studio-background-library-badge';
        badge.textContent = text('Collection · ' + backgrounds.length, 'مجموعہ · ' + backgrounds.length);
        header.appendChild(headingWrap);
        header.appendChild(badge);

        var filters = document.createElement('div');
        filters.className = 'card-studio-background-filters';
        filters.setAttribute('role', 'group');
        filters.setAttribute('aria-label', text('Background categories', 'پس منظر کی اقسام'));

        var grid = document.createElement('div');
        grid.className = 'card-studio-background-library-grid';

        backgrounds.forEach(function (background) {
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'card-studio-background-option';
            button.dataset.cardBuiltInBackground = background.id;
            button.dataset.cardBackgroundCategory = background.category;
            button.setAttribute('aria-pressed', 'false');
            button.setAttribute('aria-label', text('Use ' + background.name + ' background', background.nameUr + ' پس منظر استعمال کریں'));

            var image = document.createElement('img');
            image.src = background.thumbnailSrc || background.src;
            image.alt = '';
            image.loading = 'lazy';
            image.decoding = 'async';
            image.width = 320;
            image.height = 400;

            var label = document.createElement('span');
            label.dataset.cardBackgroundLabel = 'true';
            label.textContent = isUrdu() ? background.nameUr : background.name;

            button.appendChild(image);
            button.appendChild(label);
            button.addEventListener('click', function () { applyBackground(background, button); });
            grid.appendChild(button);
        });

        categories.forEach(function (category) {
            var filter = document.createElement('button');
            filter.type = 'button';
            filter.className = 'card-studio-background-filter';
            filter.dataset.cardBackgroundFilter = category.id;
            filter.setAttribute('aria-pressed', category.id === 'all' ? 'true' : 'false');
            filter.textContent = isUrdu() ? category.nameUr : category.name;
            filter.addEventListener('click', function () {
                filters.querySelectorAll('[data-card-background-filter]').forEach(function (item) {
                    item.setAttribute('aria-pressed', item === filter ? 'true' : 'false');
                });
                var visibleIds = filterBackgrounds(category.id).map(function (background) { return background.id; });
                grid.querySelectorAll('[data-card-built-in-background]').forEach(function (item) {
                    item.hidden = visibleIds.indexOf(item.dataset.cardBuiltInBackground) === -1;
                });
            });
            filters.appendChild(filter);
        });

        library.appendChild(header);
        library.appendChild(filters);
        library.appendChild(grid);
        templateSection.parentNode.insertBefore(library, templateSection);
        // The guided UI may already have synced the steps: make the collection follow the active step,
        // so it stays out of the Content step (WU-UXR-002 Slice E, CARD-UX-009).
        if (window.WriteUrduCardStudioUi && typeof window.WriteUrduCardStudioUi.refresh === 'function') window.WriteUrduCardStudioUi.refresh();
        else document.dispatchEvent(new CustomEvent('write-urdu:card-studio-panel-mounted'));
    }

    // A Template Library design opened directly (?template=slug) brings its designer background.
    // Wait until Card Studio has built the template's project, then load the artwork into it.
    function applyTemplateDesign() {
        var templates = window.WriteUrduTemplateLibrary;
        var slug = new URLSearchParams(window.location.search || '').get('template');
        var template = slug && templates && typeof templates.getTemplateBySlug === 'function' ? templates.getTemplateBySlug(slug) : null;
        if (!template || !template.backgroundId || !registry.getBackgroundById(template.backgroundId)) return;
        applyById(template.backgroundId);
    }

    renderLibrary();
    trackWriterFontChoice();
    if (window.WriteUrduCardStudioApp) applyTemplateDesign();
    else document.addEventListener('write-urdu:card-studio-ready', applyTemplateDesign, { once: true });
    window.WriteUrduCardStudioBackgroundLibrary.applyBackground = applyBackground;
    window.WriteUrduCardStudioBackgroundLibrary.applyById = applyById;
    document.dispatchEvent(new CustomEvent('write-urdu:card-background-library-ready'));
    document.addEventListener('write-urdu:locale-change', function () {
        var library = root.querySelector('[data-card-built-in-library]');
        if (library) library.remove();
        renderLibrary();
    });
        return true;
    }

    return {
        backgrounds: backgrounds,
        categories: categories,
        filterBackgrounds: filterBackgrounds,
        mount: mount
    };
}));
