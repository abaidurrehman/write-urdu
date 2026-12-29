(function (root) {
    'use strict';

    var document = root.document;
    var registry = root.WriteUrduCardBackgroundRegistry;
    var core = root.WriteUrduCardGalleryCore;
    var data = root.WriteUrduCardsData;
    var sharing = root.WriteUrduCuratedCardShare;
    var cardImageSharePromise = null;
    var COPY = {
        en: {
            cards: ' cards',
            unavailable: 'This browser could not open Card Studio.',
            opening: 'Opening Card Studio…',
            creating: 'Publishing your shareable link…',
            copied: 'Link copied.',
            shared: 'Share sheet opened.',
            edit: 'Make it mine',
            send: 'Send',
            sendLabel: 'Send {name}',
            editLabel: 'Personalize {name}',
            image: 'Send picture',
            imageLabel: 'Share {name} as an image',
            imagePreparing: 'Preparing image…',
            imageShared: 'Image share sheet opened.',
            imageDownloaded: 'PNG downloaded.',
            imageCancelled: 'Sharing cancelled.',
            imageFailed: 'Could not prepare this image. Try Make it mine.',
            share: 'Get link',
            shareLabel: 'Publish a shareable link for {name}',
            whatsapp: 'WhatsApp Status',
            whatsappLabel: 'Share {name} to WhatsApp Status',
            statusPreparing: 'Preparing WhatsApp Status…',
            statusShared: 'Shared — choose WhatsApp and My Status when prompted.',
            statusDownloaded: 'PNG downloaded. Open WhatsApp → Updates → Add status.',
            statusCancelled: 'Sharing cancelled.',
            statusFailed: 'Could not prepare this Status image. Try Make it mine.',
            startTitle: 'How do you want to start?',
            browseTitle: 'Find a ready-made message',
            browseCopy: 'Browse dua, Jumma, love, family, wedding and more. Pick a card and share it or personalize it.',
            browseCta: 'Browse 157 cards',
            weddingNote: 'These are congratulation messages. Need to invite guests to a Nikah, Mehndi, Baraat or Walima?',
            weddingNoteCta: 'Make a wedding invitation',
            ownTitle: 'Use my own words',
            ownCopy: 'Type or paste your Urdu once, then compare it across every card design before you choose.',
            ownCta: 'Use my words',
            personalizeTitle: 'Make this card yours',
            personalizeCopy: 'Change the Urdu words below, then share the picture, make a link, or keep editing in Card Studio.',
            personalizeLabel: 'Your Urdu message',
            personalizeShare: 'Share this image',
            personalizeLink: 'Get link',
            personalizeLinkUrl: 'Link to your card',
            personalizeLinkCopy: 'Copy',
            personalizeAdvanced: 'More editing in Card Studio',
            personalizeClose: 'Close personalization',
            personalizeEmpty: 'Add some Urdu text before sharing or continuing.',
            linkCancelled: 'No link was created.',
            manageLinks: 'Manage links'
        },
        ur: {
            cards: ' کارڈز',
            unavailable: 'یہ براؤزر کارڈ اسٹوڈیو نہیں کھول سکا۔',
            opening: 'کارڈ اسٹوڈیو کھولا جا رہا ہے…',
            creating: 'شیئر کرنے کے لیے لنک شائع کیا جا رہا ہے…',
            copied: 'لنک کاپی ہو گیا۔',
            shared: 'شیئر مینو کھل گیا۔',
            edit: 'اپنی مرضی سے بنائیں',
            send: 'بھیجیں',
            sendLabel: '{name} کارڈ بھیجیں',
            editLabel: '{name} کارڈ اپنی مرضی سے بنائیں',
            image: 'تصویر بھیجیں',
            imageLabel: '{name} کارڈ بطور تصویر شیئر کریں',
            imagePreparing: 'تصویر تیار کی جا رہی ہے…',
            imageShared: 'تصویر کا شیئر مینو کھل گیا۔',
            imageDownloaded: 'PNG ڈاؤن لوڈ ہو گیا۔',
            imageCancelled: 'شیئر منسوخ کر دیا گیا۔',
            imageFailed: 'تصویر تیار نہیں ہو سکی۔ اپنی مرضی سے بنائیں کھول کر دوبارہ کوشش کریں۔',
            share: 'لنک بنائیں',
            shareLabel: '{name} کارڈ کے لیے شیئر کرنے کا لنک بنائیں',
            whatsapp: 'واٹس ایپ اسٹیٹس',
            whatsappLabel: '{name} کارڈ واٹس ایپ اسٹیٹس پر شیئر کریں',
            statusPreparing: 'واٹس ایپ اسٹیٹس تیار کیا جا رہا ہے…',
            statusShared: 'شیئر مینو کھل گیا — واٹس ایپ اور پھر میرا اسٹیٹس منتخب کریں۔',
            statusDownloaded: 'PNG ڈاؤن لوڈ ہو گیا۔ واٹس ایپ → اپ ڈیٹس → اسٹیٹس شامل کریں کھولیں۔',
            statusCancelled: 'شیئر منسوخ کر دیا گیا۔',
            statusFailed: 'اسٹیٹس تصویر تیار نہیں ہو سکی۔ اپنی مرضی سے بنائیں کھول کر دوبارہ کوشش کریں۔',
            startTitle: 'آپ کیسے شروع کرنا چاہتے ہیں؟',
            browseTitle: 'تیار شدہ پیغام منتخب کریں',
            browseCopy: 'دعا، جمعہ، محبت، خاندان، شادی اور مزید پیغامات دیکھیں۔ کارڈ منتخب کریں، شیئر کریں یا اپنی مرضی سے بدلیں۔',
            browseCta: '157 کارڈز دیکھیں',
            weddingNote: 'یہ مبارکباد کے پیغامات ہیں۔ نکاح، مہندی، بارات یا ولیمہ کی دعوت دینا چاہتے ہیں؟',
            weddingNoteCta: 'شادی کا دعوت نامہ بنائیں',
            ownTitle: 'اپنا پیغام استعمال کریں',
            ownCopy: 'اپنا اردو متن ایک بار لکھیں یا پیسٹ کریں، پھر منتخب کرنے سے پہلے اسے تمام کارڈ ڈیزائنز پر دیکھیں۔',
            ownCta: 'اپنا پیغام استعمال کریں',
            personalizeTitle: 'اس کارڈ کو اپنا بنائیں',
            personalizeCopy: 'نیچے اردو الفاظ بدلیں، پھر تصویر شیئر کریں، لنک بنائیں یا کارڈ اسٹوڈیو میں مزید ترمیم کریں۔',
            personalizeLabel: 'آپ کا اردو پیغام',
            personalizeShare: 'یہ تصویر شیئر کریں',
            personalizeLink: 'لنک بنائیں',
            personalizeLinkUrl: 'آپ کے کارڈ کا لنک',
            personalizeLinkCopy: 'کاپی کریں',
            personalizeAdvanced: 'کارڈ اسٹوڈیو میں مزید ترمیم',
            personalizeClose: 'ذاتی تبدیلی بند کریں',
            personalizeEmpty: 'شیئر کرنے یا آگے بڑھنے سے پہلے کچھ اردو متن لکھیں۔',
            linkCancelled: 'کوئی لنک نہیں بنا۔',
            manageLinks: 'لنکس سنبھالیں'
        }
    };

    function locale() { return document.documentElement.lang === 'ur' ? 'ur' : 'en'; }
    function copyText(key, values) {
        var value = COPY[locale()][key];
        Object.keys(values || {}).forEach(function (name) { value = value.split('{' + name + '}').join(values[name]); });
        return value;
    }

    function normalizedPath() {
        var pathname = String(root.location && root.location.pathname || '/');
        if (root.WriteUrduLocaleRoute) return root.WriteUrduLocaleRoute.productPath(pathname);
        return pathname.replace(/^\/urdu(?=\/|$)/, '')
            .replace(/\.html$/i, '')
            .replace(/\/$/, '') || '/';
    }

    function localizedRoute(productPath) {
        if (root.WriteUrduLocaleRoute && typeof root.WriteUrduLocaleRoute.href === 'function') {
            return root.WriteUrduLocaleRoute.href(productPath, locale());
        }
        if (locale() === 'ur') {
            if (productPath === '/') return '/urdu/';
            return '/urdu' + productPath;
        }
        return productPath;
    }

    function pathDetailFor(card) {
        return {
            recommendationId: 'urdu-cards-to-card',
            sourceWorkspace: 'urdu-cards',
            destinationWorkspace: 'card-studio',
            pathVersion: 'urdu-cards-v1',
            releaseMarker: 'wu-urdu-cards-s1-2026-09-13-v1',
            handoffRequired: true,
            restoreRequired: true
        };
    }

    function track(name, detail) {
        try {
            if (root.WriteUrduTelemetry && typeof root.WriteUrduTelemetry.track === 'function') {
                root.WriteUrduTelemetry.track(name, detail || {});
            }
        } catch (error) {}
    }

    function ensureCardImageShare() {
        if (root.WriteUrduWhatsAppStatusShare &&
            typeof root.WriteUrduWhatsAppStatusShare.shareCard === 'function' &&
            typeof root.WriteUrduWhatsAppStatusShare.shareImage === 'function') {
            return Promise.resolve(root.WriteUrduWhatsAppStatusShare);
        }
        if (cardImageSharePromise) return cardImageSharePromise;
        cardImageSharePromise = new Promise(function (resolve, reject) {
            var script = document.createElement('script');
            script.src = root.location && root.location.protocol === 'file:' ? 'js/whatsapp-status-share.js' : '/js/whatsapp-status-share.js';
            script.async = true;
            script.onload = function () {
                var api = root.WriteUrduWhatsAppStatusShare;
                if (api && typeof api.shareCard === 'function' && typeof api.shareImage === 'function') resolve(api);
                else reject(new Error('card_image_share_api_missing'));
            };
            script.onerror = function () { reject(new Error('card_image_share_script_failed')); };
            document.head.appendChild(script);
        }).catch(function (error) {
            cardImageSharePromise = null;
            throw error;
        });
        return cardImageSharePromise;
    }

    function createStartOption(options) {
        var link = document.createElement('a');
        link.className = 'urdu-cards-start-option' + (options.primary ? ' is-primary' : '');
        link.href = options.href;
        link.dataset.urduCardsStartChoice = options.choice;

        var title = document.createElement('strong');
        title.textContent = options.title;
        link.appendChild(title);

        var copy = document.createElement('span');
        copy.textContent = options.copy;
        link.appendChild(copy);

        var cta = document.createElement('b');
        cta.textContent = options.cta + ' →';
        link.appendChild(cta);

        link.addEventListener('click', function () {
            track('card_journey_start_selected', {
                choice: options.choice,
                source_route: localizedRoute('/urdu-cards')
            });
        });
        return link;
    }

    function mountStartChoices(page, filters) {
        var hero = page.querySelector('.urdu-cards-hero');
        if (!hero || page.querySelector('[data-urdu-cards-start]')) return;

        filters.id = filters.id || 'urdu-cards-browser';

        var section = document.createElement('section');
        section.className = 'urdu-cards-start';
        section.dataset.urduCardsStart = 'true';
        section.setAttribute('aria-labelledby', 'urdu-cards-start-title');

        var heading = document.createElement('h2');
        heading.id = 'urdu-cards-start-title';
        heading.textContent = copyText('startTitle');
        section.appendChild(heading);

        var options = document.createElement('div');
        options.className = 'urdu-cards-start-options';
        options.appendChild(createStartOption({
            choice: 'ready-made',
            href: '#urdu-cards-browser',
            title: copyText('browseTitle'),
            copy: copyText('browseCopy'),
            cta: copyText('browseCta'),
            primary: true
        }));
        options.appendChild(createStartOption({
            choice: 'own-words',
            href: localizedRoute('/urdu-card-gallery'),
            title: copyText('ownTitle'),
            copy: copyText('ownCopy'),
            cta: copyText('ownCta'),
            primary: false
        }));
        section.appendChild(options);
        hero.insertAdjacentElement('afterend', section);
    }

    function mount() {
        if (normalizedPath() !== '/urdu-cards' || !registry || !core || !data || !sharing) return false;
        var page = document.querySelector('[data-urdu-cards]');
        if (!page || page.dataset.urduCardsMounted === 'true') return false;

        var filters = page.querySelector('[data-urdu-cards-filters]');
        var grid = page.querySelector('[data-urdu-cards-grid]');
        var count = page.querySelector('[data-urdu-cards-count]');
        var status = page.querySelector('[data-urdu-cards-status]');
        var cardRecords = [];

        mountStartChoices(page, filters);

        function updateCount(visible) {
            count.textContent = visible + copyText('cards');
        }

        function startEdit(card, background, button) {
            var handoff = root.WriteUrduWorkspaceHandoff;
            if (!handoff || typeof handoff.transfer !== 'function') {
                status.textContent = copyText('unavailable');
                return;
            }
            var pathDetail = pathDetailFor(card);
            if (root.WriteUrduTelemetry && typeof root.WriteUrduTelemetry.trackContinuationPath === 'function') {
                root.WriteUrduTelemetry.trackContinuationPath('selected', pathDetail);
            }
            track('tool_handoff', { target_route: '/urdu-card-studio' });
            var result = handoff.transfer({
                sourceWorkspace: 'urdu-cards',
                sourceRoute: localizedRoute('/urdu-cards'),
                targetWorkspace: 'card-studio',
                targetRoute: localizedRoute('/urdu-card-studio'),
                actionId: 'urdu-cards-to-card',
                kind: 'visual-project-seed',
                payload: { text: card.textUr, backgroundId: card.backgroundId },
                context: {
                    recommendationId: 'urdu-cards-to-card',
                    pathVersion: 'urdu-cards-v1',
                    releaseMarker: 'wu-urdu-cards-s1-2026-09-13-v1',
                    textLengthBucket: core.classifyText(card.textUr),
                    handoffRequired: true,
                    restoreRequired: true
                }
            });
            if (!result.ok) {
                status.textContent = copyText('unavailable');
                return;
            }
            if (root.WriteUrduTelemetry && typeof root.WriteUrduTelemetry.trackContinuationPath === 'function') {
                root.WriteUrduTelemetry.trackContinuationPath('handoff_created', pathDetail);
            }
            button.disabled = true;
            button.setAttribute('aria-busy', 'true');
            status.textContent = copyText('opening');
            if (root.WriteUrduTelemetry && typeof root.WriteUrduTelemetry.flush === 'function') root.WriteUrduTelemetry.flush(true);
            root.location.href = root.location.protocol === 'file:' ? 'urdu-card-studio.html' : (result.route || '/urdu-card-studio');
        }

        // Public links ask once, are reused for the same words, and can be deleted here (WU-UXR-002 Slice F).
        var manageButton = null;
        function showManageLinks() {
            if (!manageButton) {
                manageButton = document.createElement('button');
                manageButton.type = 'button';
                manageButton.className = 'urdu-cards-manage-links';
                manageButton.dataset.urduCardsManageLinks = '';
                manageButton.addEventListener('click', function () { sharing.manageLinks(); });
                status.insertAdjacentElement('afterend', manageButton);
            }
            manageButton.textContent = copyText('manageLinks');
            manageButton.hidden = false;
        }

        // Counted with event names the server already rolls up for this page; no card words are sent.
        function trackLinkResult(result) {
            if (!result || !result.published) return;
            if (!result.reused) track('share_publish_completed', { success: true });
            if (result.result === 'native_invoked') track('share_completed', { success: true });
        }

        function shareLink(card, background, output, onDone) {
            var shareOptions = {
                route: localizedRoute('/urdu-cards'),
                title: locale() === 'ur' ? 'رائٹ اردو کارڈ' : 'Write Urdu Card',
                onStatus: function (state) { if (state === 'creating') output.textContent = copyText('creating'); }
            };
            var share = background ? sharing.shareCard(card, background, shareOptions) : Promise.reject(new Error('no_background'));
            return share.then(function (result) {
                if (result.result === 'cancelled') output.textContent = copyText('linkCancelled');
                else if (result.result === 'link_copied') output.textContent = copyText('copied');
                else if (result.result === 'fallback') output.textContent = result.url;
                else output.textContent = copyText('shared');
                trackLinkResult(result);
                if (result.published) showManageLinks();
                if (onDone) onDone(result);
                return result;
            }).catch(function () {
                output.textContent = sharing.cardUrl(card, shareOptions);
            });
        }

        function startShare(card, button) {
            var background = registry.getBackgroundById(card.backgroundId);
            button.disabled = true;
            button.setAttribute('aria-busy', 'true');
            shareLink(card, background, status).then(function () {
                button.disabled = false;
                button.removeAttribute('aria-busy');
            });
        }

        function startImageShare(card, background, button, statusTarget) {
            var output = statusTarget || status;
            button.disabled = true;
            button.setAttribute('aria-busy', 'true');
            output.textContent = copyText('imagePreparing');
            track('card_image_share_attempted', {
                card_id: card.id,
                background_id: card.backgroundId,
                source_route: localizedRoute('/urdu-cards')
            });
            ensureCardImageShare().then(function (imageShare) {
                return imageShare.shareImage(card, background);
            }).then(function (result) {
                button.disabled = false;
                button.removeAttribute('aria-busy');
                if (result.result === 'shared') {
                    output.textContent = copyText('imageShared');
                    track('card_image_share_completed', { card_id: card.id, background_id: card.backgroundId, method: 'native_share' });
                    track('share_completed', { success: true });
                } else if (result.result === 'downloaded') {
                    output.textContent = copyText('imageDownloaded');
                    track('card_image_share_completed', { card_id: card.id, background_id: card.backgroundId, method: 'download_fallback' });
                    track('export_completed', { format: 'png', success: true });
                } else {
                    output.textContent = copyText('imageCancelled');
                    track('card_image_share_cancelled', { card_id: card.id, background_id: card.backgroundId });
                }
            }).catch(function () {
                button.disabled = false;
                button.removeAttribute('aria-busy');
                output.textContent = copyText('imageFailed');
                track('card_image_share_failed', { card_id: card.id, background_id: card.backgroundId });
            });
        }

        // Shared English letters → Urdu engine (input-mode.js + the Google
        // control); no transliteration code lives here.
        function loadOnce(tag, attr, url, ready) {
            if (ready()) return Promise.resolve();
            var existing = document.querySelector('[' + attr + ']');
            if (existing) {
                return new Promise(function (resolve) {
                    if (ready()) resolve();
                    else existing.addEventListener('load', resolve, { once: true });
                });
            }
            return new Promise(function (resolve, reject) {
                var node = document.createElement(tag);
                if (tag === 'link') { node.rel = 'stylesheet'; node.href = url; } else { node.src = url; node.async = true; }
                node.setAttribute(attr, 'true');
                node.onload = resolve;
                node.onerror = reject;
                document.head.appendChild(node);
            });
        }

        function mountPersonalizerInput(textarea) {
            loadOnce('link', 'data-urdu-cards-input-mode-style', '/css/input-mode.css', function () { return false; }).catch(function () {});
            loadOnce('script', 'data-urdu-cards-input-mode-script', '/js/input-mode.js', function () { return Boolean(root.WriteUrduInputMode); })
                .then(function () {
                    if (root.WriteUrduInputMode && root.WriteUrduInputMode.refresh) root.WriteUrduInputMode.refresh();
                    return loadOnce('script', 'data-urdu-cards-transliteration-script', '/js/card-gallery-transliteration.js', function () { return Boolean(root.writeUrduTransliterationControl); });
                })
                .then(function () {
                    function attach() {
                        var shared = root.WriteUrduCardGalleryTransliteration;
                        if (shared && typeof shared.attach === 'function') { shared.attach(); return; }
                        var control = root.writeUrduTransliterationControl;
                        if (control && document.contains(textarea) && typeof control.makeTransliteratable === 'function') {
                            try { control.makeTransliteratable([textarea.id]); } catch (error) { /* optional */ }
                        }
                    }
                    attach();
                    document.addEventListener('write-urdu:transliteration-ready', attach, { once: true });
                })
                .catch(function () { /* direct Urdu input keeps working */ });
        }

        function openPersonalizer(card, background, trigger, article) {
            var previous = document.querySelector('[data-urdu-cards-personalizer]');
            if (previous) previous.remove();

            var overlay = document.createElement('div');
            overlay.className = 'urdu-cards-personalizer';
            overlay.dataset.urduCardsPersonalizer = card.id;
            overlay.setAttribute('role', 'dialog');
            overlay.setAttribute('aria-modal', 'true');
            overlay.setAttribute('aria-labelledby', 'urdu-cards-personalizer-title');

            var panel = document.createElement('div');
            panel.className = 'urdu-cards-personalizer-panel';

            var header = document.createElement('div');
            header.className = 'urdu-cards-personalizer-header';
            var headingWrap = document.createElement('div');
            var heading = document.createElement('h2');
            heading.id = 'urdu-cards-personalizer-title';
            heading.textContent = copyText('personalizeTitle');
            var intro = document.createElement('p');
            intro.textContent = copyText('personalizeCopy');
            headingWrap.appendChild(heading);
            headingWrap.appendChild(intro);
            var closeButton = document.createElement('button');
            closeButton.type = 'button';
            closeButton.className = 'urdu-cards-personalizer-close';
            closeButton.setAttribute('aria-label', copyText('personalizeClose'));
            closeButton.textContent = '×';
            header.appendChild(headingWrap);
            header.appendChild(closeButton);

            var body = document.createElement('div');
            body.className = 'urdu-cards-personalizer-body';

            var preview = article.querySelector('.card-gallery-art').cloneNode(true);
            preview.classList.add('urdu-cards-personalizer-preview');
            preview.removeAttribute('aria-hidden');
            var previewText = preview.querySelector('.card-gallery-preview-text');

            var form = document.createElement('div');
            form.className = 'urdu-cards-personalizer-form';
            var label = document.createElement('label');
            label.setAttribute('for', 'urdu-cards-personalizer-text');
            label.textContent = copyText('personalizeLabel');
            var textarea = document.createElement('textarea');
            textarea.id = 'urdu-cards-personalizer-text';
            textarea.dataset.urduCardsPersonalizerText = card.id;
            textarea.lang = 'ur';
            textarea.dir = 'rtl';
            textarea.rows = 6;
            textarea.maxLength = 600;
            textarea.value = card.textUr;
            var modalStatus = document.createElement('p');
            modalStatus.className = 'urdu-cards-personalizer-status';
            modalStatus.dataset.urduCardsPersonalizerStatus = card.id;
            modalStatus.setAttribute('role', 'status');
            modalStatus.setAttribute('aria-live', 'polite');

            var actions = document.createElement('div');
            actions.className = 'urdu-cards-personalizer-actions';
            var shareButton = document.createElement('button');
            shareButton.type = 'button';
            shareButton.className = 'urdu-cards-personalizer-share';
            shareButton.dataset.urduCardsPersonalizerShare = card.id;
            shareButton.textContent = copyText('personalizeShare');
            var linkButton = document.createElement('button');
            linkButton.type = 'button';
            linkButton.className = 'urdu-cards-personalizer-link';
            linkButton.dataset.urduCardsPersonalizerLink = card.id;
            linkButton.textContent = copyText('personalizeLink');
            var advancedButton = document.createElement('button');
            advancedButton.type = 'button';
            advancedButton.className = 'urdu-cards-personalizer-advanced';
            advancedButton.dataset.urduCardsPersonalizerAdvanced = card.id;
            advancedButton.textContent = copyText('personalizeAdvanced');
            actions.appendChild(shareButton);
            actions.appendChild(linkButton);
            actions.appendChild(advancedButton);

            // The made link stays visible with Copy, so it is never only in the clipboard (CARD-UX-013).
            var linkRow = document.createElement('div');
            linkRow.className = 'urdu-cards-personalizer-link-row';
            linkRow.hidden = true;
            var linkField = document.createElement('input');
            linkField.type = 'text';
            linkField.readOnly = true;
            linkField.dir = 'ltr';
            linkField.dataset.urduCardsPersonalizerUrl = '';
            linkField.setAttribute('aria-label', copyText('personalizeLinkUrl'));
            var linkCopy = document.createElement('button');
            linkCopy.type = 'button';
            linkCopy.textContent = copyText('personalizeLinkCopy');
            linkCopy.addEventListener('click', function () {
                sharing.copyLink(linkField.value).then(function (result) {
                    if (result.result === 'link_copied') modalStatus.textContent = copyText('copied');
                    else { linkField.focus(); linkField.select(); }
                });
            });
            linkRow.appendChild(linkField);
            linkRow.appendChild(linkCopy);

            var inputMode = document.createElement('div');
            inputMode.className = 'input-mode-control input-mode-control-card urdu-cards-personalizer-input-mode';
            inputMode.setAttribute('data-input-mode-control', '');
            inputMode.setAttribute('data-input-mode-storage', 'urdu-cards-personalizer');
            inputMode.setAttribute('data-input-mode-targets', '#urdu-cards-personalizer-text');
            inputMode.setAttribute('role', 'group');
            inputMode.setAttribute('aria-label', document.documentElement.lang === 'ur' ? 'تحریر کا طریقہ' : 'Input mode');
            inputMode.innerHTML = '<span class="input-mode-title" data-input-mode-title>Input mode</span>' +
                '<button type="button" class="input-mode-option" data-input-mode-option="roman" aria-pressed="true">English letters → Urdu</button>' +
                '<button type="button" class="input-mode-option" data-input-mode-option="direct" aria-pressed="false">Type Urdu directly</button>' +
                '<span class="input-mode-note" data-input-mode-note></span>';

            form.appendChild(label);
            form.appendChild(inputMode);
            form.appendChild(textarea);
            form.appendChild(modalStatus);
            form.appendChild(linkRow);
            form.appendChild(actions);
            body.appendChild(preview);
            body.appendChild(form);
            panel.appendChild(header);
            panel.appendChild(body);
            overlay.appendChild(panel);
            document.body.appendChild(overlay);
            document.body.classList.add('urdu-cards-dialog-open');

            track('card_personalize_opened', { card_id: card.id, background_id: card.backgroundId });

            function personalizedCard() {
                var text = textarea.value.trim();
                if (!text) {
                    modalStatus.textContent = copyText('personalizeEmpty');
                    return null;
                }
                return Object.assign({}, card, { textUr: text });
            }

            function close(options) {
                options = options || {};
                document.removeEventListener('keydown', onKeydown, true);
                overlay.remove();
                document.body.classList.remove('urdu-cards-dialog-open');
                if (!options.skipFocus && trigger && document.contains(trigger)) trigger.focus();
            }

            function onKeydown(event) {
                // Escape belongs to a link dialog opened on top of this one.
                if (event.key === 'Escape' && !document.querySelector('dialog[open]')) close();
            }

            textarea.addEventListener('input', function () {
                previewText.textContent = textarea.value || ' ';
                modalStatus.textContent = '';
                var empty = !textarea.value.trim();
                shareButton.disabled = empty;
                linkButton.disabled = empty;
                advancedButton.disabled = empty;
                linkRow.hidden = true;
            });
            linkButton.addEventListener('click', function () {
                var edited = personalizedCard();
                if (!edited) return;
                linkButton.disabled = true;
                linkButton.setAttribute('aria-busy', 'true');
                shareLink(edited, background, modalStatus, function (result) {
                    if (result.published && result.url) {
                        linkField.value = result.url;
                        linkRow.hidden = false;
                        // Clipboard unavailable: the field already shows the link, so don't repeat it.
                        if (result.result === 'fallback') modalStatus.textContent = '';
                    }
                }).then(function () {
                    linkButton.disabled = false;
                    linkButton.removeAttribute('aria-busy');
                });
            });
            shareButton.addEventListener('click', function () {
                var edited = personalizedCard();
                if (!edited) return;
                startImageShare(edited, background, shareButton, modalStatus);
            });
            advancedButton.addEventListener('click', function () {
                var edited = personalizedCard();
                if (!edited) return;
                track('card_personalize_advanced_selected', { card_id: card.id, background_id: card.backgroundId });
                close({ skipFocus: true });
                startEdit(edited, background, advancedButton);
            });
            closeButton.addEventListener('click', function () { close(); });
            overlay.addEventListener('click', function (event) { if (event.target === overlay) close(); });
            document.addEventListener('keydown', onKeydown, true);
            mountPersonalizerInput(textarea);
            textarea.focus();
            textarea.setSelectionRange(textarea.value.length, textarea.value.length);
        }

        function startWhatsAppStatus(card, background, button) {
            button.disabled = true;
            button.setAttribute('aria-busy', 'true');
            status.textContent = copyText('statusPreparing');
            track('card_whatsapp_status_share_attempted', {
                card_id: card.id,
                background_id: card.backgroundId,
                source_route: localizedRoute('/urdu-cards')
            });
            ensureCardImageShare().then(function (imageShare) {
                return imageShare.shareCard(card, background);
            }).then(function (result) {
                button.disabled = false;
                button.removeAttribute('aria-busy');
                if (result.result === 'shared') {
                    status.textContent = copyText('statusShared');
                    track('card_whatsapp_status_share_completed', { card_id: card.id, background_id: card.backgroundId, method: 'native_share' });
                    track('share_completed', { success: true });
                } else if (result.result === 'downloaded') {
                    status.textContent = copyText('statusDownloaded');
                    track('card_whatsapp_status_share_completed', { card_id: card.id, background_id: card.backgroundId, method: 'download_fallback' });
                    track('export_completed', { format: 'png', success: true });
                } else {
                    status.textContent = copyText('statusCancelled');
                    track('card_whatsapp_status_share_cancelled', { card_id: card.id, background_id: card.backgroundId });
                }
            }).catch(function () {
                button.disabled = false;
                button.removeAttribute('aria-busy');
                status.textContent = copyText('statusFailed');
                track('card_whatsapp_status_share_failed', { card_id: card.id, background_id: card.backgroundId });
            });
        }

        // One Send panel open at a time; Escape closes it and returns focus to its Send button.
        var openSheet = null;
        function closeSendSheet(returnFocus) {
            if (!openSheet) return;
            openSheet.sheet.hidden = true;
            openSheet.button.setAttribute('aria-expanded', 'false');
            if (returnFocus) openSheet.button.focus();
            openSheet = null;
        }
        function toggleSendSheet(button, sheet) {
            var wasOpen = openSheet && openSheet.sheet === sheet;
            closeSendSheet(false);
            if (wasOpen) return;
            sheet.hidden = false;
            button.setAttribute('aria-expanded', 'true');
            openSheet = { button: button, sheet: sheet };
        }
        document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && openSheet) closeSendSheet(true); });

        function createCard(card) {
            var background = registry.getBackgroundById(card.backgroundId);
            if (!background) return;

            var article = document.createElement('article');
            article.className = 'card-gallery-card';
            article.id = 'card-' + card.id;
            article.dataset.category = card.category;
            article.dataset.textTier = core.previewTextTier(card.textUr);

            var art = document.createElement('div');
            art.className = 'card-gallery-art';
            art.setAttribute('aria-hidden', 'true');

            var image = document.createElement('img');
            image.src = background.thumbnailSrc || background.src;
            image.alt = '';
            image.loading = 'lazy';
            image.decoding = 'async';
            image.width = 320;
            image.height = 400;
            art.appendChild(image);

            var overlay = document.createElement('span');
            overlay.className = 'card-gallery-overlay';
            overlay.style.backgroundColor = background.overlayColor;
            overlay.style.opacity = String(background.overlayOpacity);
            art.appendChild(overlay);

            var safeArea = document.createElement('div');
            var insets = core.safeAreaStyle(background.safeArea);
            safeArea.className = 'card-gallery-safe-area';
            safeArea.style.top = insets.top;
            safeArea.style.right = insets.right;
            safeArea.style.bottom = insets.bottom;
            safeArea.style.left = insets.left;
            safeArea.style.textAlign = background.preferredAlign;

            var text = document.createElement('p');
            text.className = 'card-gallery-preview-text';
            text.lang = 'ur';
            text.dir = 'rtl';
            text.style.color = background.textColor;
            text.textContent = card.textUr;
            safeArea.appendChild(text);
            art.appendChild(safeArea);

            var details = document.createElement('div');
            details.className = 'card-gallery-card-details';
            var names = document.createElement('div');
            names.className = 'card-gallery-card-names';
            var name = document.createElement('h2');
            name.textContent = locale() === 'ur' ? background.nameUr : background.name;
            // Screen readers hear the same card name sighted users see, not the internal id.
            var cardName = name.textContent;
            names.appendChild(name);
            details.appendChild(names);

            // One main action and one Send button; Send opens the four ways out (WU-UXR-002 Slice N, CARD-UX-010).
            var actions = document.createElement('div');
            actions.className = 'urdu-cards-actions';

            var edit = document.createElement('button');
            edit.type = 'button';
            edit.className = 'urdu-cards-edit';
            edit.dataset.urduCardsEdit = card.id;
            edit.textContent = copyText('edit');
            edit.setAttribute('aria-label', copyText('editLabel', { name: cardName }));
            edit.addEventListener('click', function () { openPersonalizer(card, background, edit, article); });

            var sheetId = 'urdu-cards-send-' + card.id;
            var send = document.createElement('button');
            send.type = 'button';
            send.className = 'urdu-cards-send';
            send.dataset.urduCardsSend = card.id;
            send.textContent = copyText('send');
            send.setAttribute('aria-label', copyText('sendLabel', { name: cardName }));
            send.setAttribute('aria-expanded', 'false');
            send.setAttribute('aria-controls', sheetId);

            actions.appendChild(edit);
            actions.appendChild(send);

            var sheet = document.createElement('div');
            sheet.className = 'urdu-cards-send-sheet';
            sheet.id = sheetId;
            sheet.hidden = true;
            sheet.setAttribute('role', 'group');
            sheet.setAttribute('aria-label', copyText('sendLabel', { name: cardName }));
            sheet.dataset.urduCardsSendSheet = card.id;

            var imageShare = document.createElement('button');
            imageShare.type = 'button';
            imageShare.className = 'urdu-cards-image';
            imageShare.dataset.urduCardsImageShare = card.id;
            imageShare.textContent = copyText('image');
            imageShare.setAttribute('aria-label', copyText('imageLabel', { name: cardName }));
            imageShare.addEventListener('click', function () { startImageShare(card, background, imageShare); });

            var share = document.createElement('button');
            share.type = 'button';
            share.className = 'urdu-cards-share';
            share.dataset.urduCardsShare = card.id;
            share.textContent = copyText('share');
            share.setAttribute('aria-label', copyText('shareLabel', { name: cardName }));
            share.addEventListener('click', function () { startShare(card, share); });

            // The one-tap Status picture; the Instagram size button is added by urdu-cards-social-formats.js.
            var whatsapp = document.createElement('button');
            whatsapp.type = 'button';
            whatsapp.className = 'urdu-cards-whatsapp';
            whatsapp.dataset.urduCardsWhatsappStatus = card.id;
            whatsapp.textContent = copyText('whatsapp');
            whatsapp.setAttribute('aria-label', copyText('whatsappLabel', { name: cardName }));
            whatsapp.addEventListener('click', function () { startWhatsAppStatus(card, background, whatsapp); });

            sheet.appendChild(imageShare);
            sheet.appendChild(share);
            sheet.appendChild(whatsapp);

            send.addEventListener('click', function () { toggleSendSheet(send, sheet); });

            article.appendChild(art);
            article.appendChild(details);
            article.appendChild(actions);
            article.appendChild(sheet);
            grid.appendChild(article);

            cardRecords.push({ article: article, card: card, text: text });
        }

        var weddingNote = document.createElement('p');
        weddingNote.className = 'urdu-cards-wedding-note';
        weddingNote.hidden = true;
        weddingNote.appendChild(document.createTextNode(copyText('weddingNote') + ' '));
        var weddingLink = document.createElement('a');
        weddingLink.href = '/urdu-wedding-invitation-maker';
        weddingLink.textContent = copyText('weddingNoteCta');
        weddingNote.appendChild(weddingLink);
        filters.insertAdjacentElement('afterend', weddingNote);

        function selectFilter(button) {
            var category = button.dataset.urduCardsFilter;
            weddingNote.hidden = category !== 'wedding';
            filters.querySelectorAll('[data-urdu-cards-filter]').forEach(function (item) {
                item.setAttribute('aria-pressed', item === button ? 'true' : 'false');
            });
            var visible = 0;
            cardRecords.forEach(function (record) {
                record.article.hidden = category !== 'all' && record.card.category !== category;
                if (!record.article.hidden) visible += 1;
            });
            updateCount(visible);
            scheduleFit();
        }

        // Shrink any card whose wording overflows its design's safe area, so text never runs
        // over the artwork (the same fit Card Gallery uses).
        var fitTimer = 0;
        function scheduleFit() {
            if (typeof core.fitPreviewText !== 'function') return;
            root.clearTimeout(fitTimer);
            fitTimer = root.setTimeout(fitCards, 120);
        }

        function fitCards() {
            var index = 0;
            function step() {
                var end = Math.min(index + 12, cardRecords.length);
                for (; index < end; index += 1) {
                    var record = cardRecords[index];
                    if (record.article.hidden) continue;
                    record.article.dataset.textFits = core.fitPreviewText(record.text, record.text.parentNode).fits ? 'true' : 'false';
                }
                if (index < cardRecords.length) root.requestAnimationFrame(step);
            }
            step();
        }

        data.getCardCategories().forEach(function (category) {
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'card-gallery-filter';
            button.dataset.urduCardsFilter = category.id;
            button.setAttribute('aria-pressed', category.id === 'all' ? 'true' : 'false');
            button.textContent = locale() === 'ur' ? category.nameUr : category.name + ' · ' + category.nameUr;
            button.addEventListener('click', function () { selectFilter(button); });
            filters.appendChild(button);
        });

        data.getAllCards().forEach(createCard);
        updateCount(cardRecords.length);
        scheduleFit();
        root.addEventListener('resize', scheduleFit);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleFit);
        page.dataset.urduCardsMounted = 'true';
        root.WriteUrduCardsApp = {
            getDiagnostics: function () {
                return {
                    shells: cardRecords.length,
                    whatsappStatusShareLoaded: Boolean(root.WriteUrduWhatsAppStatusShare),
                    imageShareLoaded: Boolean(root.WriteUrduWhatsAppStatusShare && root.WriteUrduWhatsAppStatusShare.shareImage),
                    personalizerOpen: Boolean(document.querySelector('[data-urdu-cards-personalizer]'))
                };
            }
        };
        return true;
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
    else mount();
}(window));