(function () {
    'use strict';

    var core = window.WriteUrduCardStudio;
    if (!core) return;
    var social = window.WriteUrduSocialMaker;
    var socialConfig = social && social.getModeFromLocation ? social.getModeFromLocation(window.location) : null;
    var nameArtMode = new URLSearchParams(window.location.search || '').get('nameArt') === '1';
    var templateLibrary = window.WriteUrduTemplateLibrary;
    var root = document.querySelector('[data-card-studio]');
    if (!root) return;

    var DB_NAME = 'writeUrduCardStudio';
    var DB_VERSION = 1;
    var projectKey = socialConfig && social.storageKey ? social.storageKey(socialConfig.id) : 'writeUrdu.cardStudio.project';
    var incomingKey = 'writeUrdu.cardStudio.incoming';
    var state = core.createDefaultCardProject('');
    var canvas = document.getElementById('cardCanvas');
    var ctx = canvas.getContext('2d');
    var currentAsset = null;
    var currentObjectUrl = null;
    var renderToken = 0;
    var renderQueued = false;
    var saveTimer = 0;
    var saveStateKey = '';
    var storageWarningShown = false;
    var lastPressedButton = null;
    var dbPromise = null;
    var locale = 'en';
    var userChanged = false;
    // A hand-off, template link or incoming text starts a new card; the latest saved card must not replace it (CARD-UX-002).
    var startedFresh = false;
    var attributionUnticked = false;
    var savePending = false;
    var RECENT_LIMIT = 20;
    var HANDOFF_KEY = 'write-urdu:workspace-handoff:v2:card-studio';
    // Writers that can send text here. "Back to your writing" appears only for them and returns to that writer
    // (WU-UXR-002 Slice E, CARD-UX-038).
    var WRITER_ROUTES = { 'basic-writer': '/', 'rich-editor': '/urdu-editor', 'urdu-keyboard': '/urdu-keyboard' };
    var incomingSource = '';
    var transliterationAttempt = 0;
    var transliterationStatusKey = 'transliterationLoading';
    var interactionState = { selectedObjectId: null, editingObjectId: null };
    var currentLayouts = {};
    var socialExportFormat = 'png';
    var socialJpegQuality = .9;
    var emptyCueKey = 'writeUrdu.cardStudio.emptyStateCue.v1';
    var emptyCueDismissed = false;
    try { emptyCueDismissed = localStorage.getItem(emptyCueKey) === '1'; } catch (error) {}

    var copy = {
        en: { title:'Urdu Card Studio', subtitle:'Turn your Urdu words into a polished shareable image.', templateFrom:'Template: ', templateApplied:'Library template applied', back:'Back to your writing', skipToText:'Skip to card text', reset:'Reset', share:'Share', download:'Download PNG', sizeHeading:'Canvas', presetLabel:'Output preset', templateHeading:'Template', textHeading:'Content', textLabel:'Card text', emptyCueTitle:'Start here', emptyCueBody:' Type in this field; your words appear on the card preview.', emptyCueDismiss:'Got it', characters:'{n} characters', transliterationLoading:'Roman Urdu input is loading…', transliterationReady:'Roman Urdu input is ready. Press Space after each word, including when editing on the card.', transliterationUnavailable:'Roman Urdu input is unavailable. Check your connection and retry.', retryTransliteration:'Retry transliteration', attributionLabel:'Author or source (optional)', showAttribution:'Show author or source', typographyHeading:'Text style', fontLabel:'Font', autoFit:'Auto-fit text to the card', emphasisLabel:'Make the first line a heading', fontSizeLabel:'Font size', alignmentLabel:'Alignment', verticalLabel:'Vertical', lineHeightLabel:'Line height', textColorLabel:'Text colour', shadowLabel:'Shadow', layoutHeading:'Layout', selectedObjectLabel:'Selected object', mainText:'Main text', authorSource:'Author/source', xPosition:'X position (%)', yPosition:'Y position (%)', textBoxWidth:'Text-box width (%)', centerHorizontally:'Centre horizontally', centerVertically:'Centre vertically', resetLayout:'Reset layout', textSelected:'Text selected', edit:'Edit', left:'Left', centre:'Centre', right:'Right', resetPosition:'Reset position', done:'Done', cancel:'Cancel', backgroundHeading:'Background', backgroundTypeLabel:'Background type', backgroundColorLabel:'Background colour', gradientLabel:'Gradient', uploadLabel:'Upload a local JPG, PNG or WebP', privacy:'Saved only on this device. Nothing is uploaded unless you choose Publish & Share.', removeImage:'Remove image', fitLabel:'Image fit', overlayColorLabel:'Overlay colour', overlayLabel:'Text readability', positionXLabel:'Horizontal position', positionYLabel:'Vertical position', brandingHeading:'Branding', watermarkLabel:'Show Write-Urdu.com watermark', watermarkPositionLabel:'Watermark position', saved:'Saved on this device', saving:'Saving…', storageUnavailable:'Your card can still be created, but this browser could not save it locally.', preparing:'Preparing image…', downloaded:'PNG downloaded.', shared:'Share sheet opened.', shareFallback:'Picture saved to your device — attach it in WhatsApp or Instagram.', resetConfirm:'Reset this card and discard its current design?', resetDone:'Card reset.', undo:'Undo', templatePhotoKept:'Text style applied. Your photo was kept.', useTemplateBackground:'Use template background', emptyText:'Add some Urdu text before exporting.', imageError:'This image could not be opened. Choose a JPG, PNG or WebP file smaller than 15 MB.', imageRemoved:'Background image removed.', fitWarning:'This text is larger than the available card area. Reduce the text or switch on auto-fit.', fitWarningAuto:'This text is too long for this size even at the smallest readable size. Shorten it or choose a taller format.', noImage:'Choose a local image to use this background.' },
        ur: { title:'اردو کارڈ اسٹوڈیو', subtitle:'اپنے اردو الفاظ کو خوب صورت، شیئر کرنے کے قابل تصویر بنائیں۔', templateFrom:'ٹیمپلیٹ: ', templateApplied:'لائبریری ٹیمپلیٹ لاگو ہے', back:'اپنی تحریر پر واپس جائیں', skipToText:'کارڈ کے متن پر جائیں', reset:'دوبارہ ترتیب دیں', share:'شیئر کریں', download:'PNG ڈاؤن لوڈ کریں', sizeHeading:'سائز', presetLabel:'آؤٹ پٹ سائز', templateHeading:'ڈیزائن', textHeading:'متن', textLabel:'کارڈ کا متن', emptyCueTitle:'یہاں سے شروع کریں', emptyCueBody:' اس خانے میں لکھیں؛ آپ کا متن کارڈ کے پیش منظر میں ظاہر ہوگا۔', emptyCueDismiss:'سمجھ گیا', characters:'{n} حروف', transliterationLoading:'رومن اردو کی تحریر تبدیلی لوڈ ہو رہی ہے…', transliterationReady:'رومن اردو ان پٹ تیار ہے۔ ہر لفظ کے بعد Space دبائیں۔', transliterationUnavailable:'رومن اردو ان پٹ دستیاب نہیں۔ کنکشن دیکھ کر دوبارہ کوشش کریں۔', retryTransliteration:'دوبارہ کوشش کریں', attributionLabel:'مصنف یا ماخذ (اختیاری)', showAttribution:'مصنف یا ماخذ دکھائیں', typographyHeading:'خط اور انداز', fontLabel:'فونٹ', autoFit:'متن کو کارڈ کے مطابق خودکار فٹ کریں', emphasisLabel:'پہلی سطر کو سرخی بنائیں', fontSizeLabel:'فونٹ کا سائز', alignmentLabel:'سیدھ', verticalLabel:'عمودی جگہ', lineHeightLabel:'سطری فاصلہ', textColorLabel:'متن کا رنگ', shadowLabel:'سایہ', layoutHeading:'ترتیب', selectedObjectLabel:'منتخب جزو', mainText:'مرکزی متن', authorSource:'مصنف یا ماخذ', xPosition:'افقی مقام (%)', yPosition:'عمودی مقام (%)', textBoxWidth:'متن کے خانے کی چوڑائی (%)', centerHorizontally:'افقی مرکز', centerVertically:'عمودی مرکز', resetLayout:'ترتیب دوبارہ بنائیں', textSelected:'متن منتخب ہے', edit:'ترمیم', left:'بائیں', centre:'درمیان', right:'دائیں', resetPosition:'مقام دوبارہ بنائیں', done:'مکمل', cancel:'منسوخ', backgroundHeading:'پس منظر', backgroundTypeLabel:'پس منظر کی قسم', backgroundColorLabel:'پس منظر کا رنگ', gradientLabel:'گریڈینٹ', uploadLabel:'مقامی JPG، PNG یا WebP اپ لوڈ کریں', privacy:'صرف اسی آلے پر محفوظ ہے۔ جب تک آپ شائع اور شیئر نہ کریں، کچھ اپ لوڈ نہیں ہوتا۔', removeImage:'تصویر ہٹائیں', fitLabel:'تصویر کی مطابقت', overlayColorLabel:'اوورلے کا رنگ', overlayLabel:'متن پڑھنے میں آسانی', positionXLabel:'افقی جگہ', positionYLabel:'عمودی جگہ', brandingHeading:'برانڈنگ', watermarkLabel:'Write-Urdu.com واٹرمارک دکھائیں', watermarkPositionLabel:'واٹرمارک کی جگہ', saved:'اسی آلے پر محفوظ ہے', saving:'محفوظ کیا جا رہا ہے…', storageUnavailable:'کارڈ بن سکتا ہے، لیکن یہ براؤزر اسے مقامی طور پر محفوظ نہیں کر سکا۔', preparing:'تصویر تیار کی جا رہی ہے…', downloaded:'PNG ڈاؤن لوڈ ہو گیا۔', shared:'شیئر ونڈو کھول دی گئی۔', shareFallback:'تصویر آپ کے آلے میں محفوظ ہو گئی — اب اسے واٹس ایپ یا انسٹاگرام میں لگا دیں۔', resetConfirm:'کیا اس کارڈ کا موجودہ ڈیزائن ختم کر کے دوبارہ ترتیب دیں؟', resetDone:'کارڈ نئے سرے سے شروع ہو گیا۔', undo:'واپس لائیں', templatePhotoKept:'متن کا انداز لگ گیا، آپ کی تصویر وہی رہی۔', useTemplateBackground:'ٹیمپلیٹ کا پس منظر لگائیں', emptyText:'برآمد کرنے سے پہلے کچھ اردو متن شامل کریں۔', imageError:'یہ تصویر نہیں کھل سکی۔ 15 MB سے کم JPG، PNG یا WebP فائل منتخب کریں۔', imageRemoved:'پس منظر کی تصویر ہٹا دی گئی۔', fitWarning:'یہ متن کارڈ کے دستیاب حصے سے بڑا ہے۔ متن کم کریں یا خودکار فٹ آن کریں۔', fitWarningAuto:'یہ متن سب سے چھوٹے پڑھنے کے قابل سائز پر بھی اس کارڈ میں پورا نہیں آتا۔ متن مختصر کریں یا لمبا فارمیٹ چنیں۔', noImage:'اس پس منظر کے لیے مقامی تصویر منتخب کریں۔', templateNames:{'classic-nastaliq':'روایتی نستعلیق', midnight:'آدھی رات', 'minimal-white':'سادہ سفید', emerald:'زمرد', paper:'کاغذ', 'photo-quote':'تصویری اقتباس', 'sunflower-bloom':'سورج مکھی', 'golden-mandala':'سنہری منڈلا', 'botanical-frame':'نباتاتی فریم'} }
    };

    copy.en.subtitle = 'Design, move, edit and export Urdu cards in your browser.';
    copy.ur.subtitle = 'براؤزر میں اردو کارڈ بنائیں، متن منتقل کریں، ترمیم کریں اور برآمد کریں۔';
    copy.en.canvasHelp = 'Select text to move or resize it. Choose Edit, or double-click, to type directly on the card.';
    copy.ur.canvasHelp = 'متن منتخب کر کے اسے منتقل یا بڑا چھوٹا کریں۔ کارڈ پر لکھنے کے لیے ترمیم منتخب کریں یا دو بار کلک کریں۔';
    copy.ur.transliterationReady = 'رومن اردو ان پٹ تیار ہے۔ ہر لفظ کے بعد Space دبائیں، کارڈ پر ترمیم کرتے وقت بھی۔';
    copy.en.tooltips = { edit:'Edit text', left:'Align left', centre:'Align centre', right:'Align right', resetPosition:'Reset text position', done:'Done editing', cancel:'Cancel editing' };
    copy.ur.tooltips = { edit:'متن میں ترمیم', left:'بائیں سیدھ', centre:'درمیانی سیدھ', right:'دائیں سیدھ', resetPosition:'متن کی جگہ دوبارہ بنائیں', done:'ترمیم مکمل کریں', cancel:'ترمیم منسوخ کریں' };
    copy.en.exportEyebrow = 'Ready to share?';
    copy.ur.exportEyebrow = 'شیئر کرنے کے لیے تیار ہیں؟';
    copy.en.exportHeading = 'Finish your card';
    copy.ur.exportHeading = 'اپنا کارڈ مکمل کریں';
    copy.en.exportHelp = 'Your preview is exported at the exact dimensions shown on the canvas.';
    copy.ur.exportHelp = 'آپ کا پیش منظر کینوس پر دکھائے گئے عین طول و عرض میں برآمد کیا جائے گا۔';
    copy.en.exportPrivacy = 'Download saves a picture for WhatsApp Status or Instagram. Publish & Share makes a public link anyone can open, best for WhatsApp chats and Facebook.';
    copy.ur.exportPrivacy = 'ڈاؤن لوڈ سے تصویر آپ کے آلے میں محفوظ ہو جاتی ہے، جو واٹس ایپ اسٹیٹس یا انسٹاگرام کے لیے ہے۔ شائع اور شیئر کریں سے ایک عوامی لنک بنتا ہے جسے کوئی بھی کھول سکتا ہے؛ یہ واٹس ایپ چیٹ اور فیس بک کے لیے بہتر ہے۔';
    Object.assign(copy.en, { recentTitle:'Recent cards on this device', recentNote:'Saved only in this browser. Other phones and cleared browsers won\'t have them.', recentOpen:'Open', recentCurrent:'Open now', recentEmpty:'Empty card', makerAuthor:'Poet / author (optional)', makerShowAuthor:'Show poet / author', forked:'Started a new card. Your previous card is in Recent cards.' });
    Object.assign(copy.ur, { recentTitle:'اس آلے پر حالیہ کارڈ', recentNote:'صرف اسی براؤزر میں محفوظ ہیں۔ دوسرے فون یا صاف کیا گیا براؤزر انہیں نہیں دکھائے گا۔', recentOpen:'کھولیں', recentCurrent:'کھلا ہوا ہے', recentEmpty:'خالی کارڈ', makerAuthor:'شاعر / مصنف (اختیاری)', makerShowAuthor:'شاعر / مصنف دکھائیں', forked:'نیا کارڈ شروع ہو گیا۔ آپ کا پچھلا کارڈ حالیہ کارڈز میں موجود ہے۔' });

    if (socialConfig) {
        copy.en.title = socialConfig.title;
        copy.en.subtitle = socialConfig.subtitle;
        root.dataset.cardSocialMode = socialConfig.id;
        document.body.classList.add('social-maker-embedded');
        root.querySelectorAll('[data-social-only]').forEach(function (element) { element.hidden = false; });
        var socialTitle = root.querySelector('[data-social-title]');
        var socialSubtitle = root.querySelector('[data-social-subtitle]');
        if (socialTitle) socialTitle.textContent = socialConfig.title;
        if (socialSubtitle) socialSubtitle.textContent = socialConfig.subtitle;
        document.title = socialConfig.title + ' – Write Urdu';
    }
    if (nameArtMode) {
        document.body.classList.add('name-art-embedded');
        root.dataset.cardNameArtMode = 'true';
        document.title = 'Urdu Name Art Studio – Write Urdu';
    }

    function t(key) { var value = (copy[locale] && copy[locale][key]) || copy.en[key] || key; var args = Array.prototype.slice.call(arguments, 1); return value.replace('{n}', args[0] == null ? '' : args[0]); }
    function notify(message, type) { if (window.WriteUrduUI && window.WriteUrduUI.notify) window.WriteUrduUI.notify(message, type); else setStatus(message, type); }
    // Errors stay until the person's next input or click; later progress messages do not replace them (WU-UXR-002 Slice B).
    function setStatus(message, type) { var target = root.querySelector('[data-card-status]'); if (!target) return; if (type !== 'error' && target.dataset.sticky === 'true') return; target.textContent = message || ''; target.className = 'card-studio-status' + (type === 'error' ? ' card-studio-error' : ''); target.dataset.sticky = type === 'error' ? 'true' : ''; }
    function releaseStickyStatus() { var target = root.querySelector('[data-card-status]'); if (target) target.dataset.sticky = ''; }
    // A refused action also shows next to the pressed button (a bar at the bottom on phones) for at least six seconds.
    function refuse(message) {
        setStatus(message, 'error');
        var previous = document.querySelector('[data-card-toast]'); if (previous) previous.remove();
        var toast = document.createElement('div'); toast.className = 'card-studio-toast'; toast.setAttribute('data-card-toast', ''); toast.setAttribute('role', 'alert'); toast.textContent = message;
        document.body.appendChild(toast);
        var anchor = lastPressedButton && document.contains(lastPressedButton) ? lastPressedButton.getBoundingClientRect() : null;
        if (anchor && anchor.width && window.innerWidth > 900) { toast.style.top = Math.min(window.innerHeight - toast.offsetHeight - 16, anchor.bottom + 8) + 'px'; toast.style.left = Math.max(16, Math.min(window.innerWidth - toast.offsetWidth - 16, anchor.left)) + 'px'; }
        else toast.classList.add('is-docked');
        function dismiss() { toast.remove(); document.removeEventListener('pointerdown', dismiss, true); document.removeEventListener('keydown', dismiss, true); }
        window.setTimeout(function () { document.addEventListener('pointerdown', dismiss, true); document.addEventListener('keydown', dismiss, true); }, 0);
        window.setTimeout(dismiss, 6500);
    }
    function socialPreset() { return getPreset(); }
    function socialSafeArea() { return socialConfig && social.getSafeArea ? social.getSafeArea(socialConfig.id, socialPreset()) : null; }
    function syncSocialControls() {
        if (!socialConfig || !social) return;
        var preset = socialPreset();
        var area = socialSafeArea();
        var guide = root.querySelector('[data-card-safe-area]');
        var toggle = root.querySelector('[data-social-safe-toggle]');
        var format = root.querySelector('[data-social-export-format]');
        var quality = root.querySelector('[data-social-jpeg-quality]');
        var qualityWrap = root.querySelector('[data-social-quality-wrap]');
        var qualityValue = root.querySelector('[data-social-quality-value]');
        var warning = root.querySelector('[data-social-safe-warning]');
        var guideLabel = root.querySelector('[data-card-safe-area-label]');
        if (guide && area) {
            guide.style.setProperty('--safe-top', (area.top / preset.height * 100) + '%');
            guide.style.setProperty('--safe-right', (area.right / preset.width * 100) + '%');
            guide.style.setProperty('--safe-bottom', (area.bottom / preset.height * 100) + '%');
            guide.style.setProperty('--safe-left', (area.left / preset.width * 100) + '%');
            guide.setAttribute('data-label', socialConfig.guideLabel);
            guide.hidden = !(toggle ? toggle.checked : true);
            if (guideLabel) guideLabel.textContent = socialConfig.guideLabel;
        }
        if (format) format.value = socialExportFormat;
        root.querySelectorAll('[data-card-action="download"]').forEach(function (button) { button.textContent = 'Download ' + (socialExportFormat === 'jpeg' ? 'JPEG' : 'PNG'); });
        if (quality) quality.value = socialJpegQuality;
        if (qualityWrap) qualityWrap.hidden = socialExportFormat !== 'jpeg';
        if (qualityValue) qualityValue.textContent = Math.round(socialJpegQuality * 100) + '%';
        if (warning && area) {
            var objects = { text: objectRect('text') };
            if (state.attribution.enabled && state.attribution.value.trim()) objects.attribution = objectRect('attribution');
            var result = social.evaluateSafeArea(objects, preset, area);
            warning.hidden = result.valid;
            warning.textContent = result.valid ? '' : 'Some text extends outside the recommended safe area. Move or resize it before downloading.';
        }
    }
    function copySocialCaption() {
        if (!socialConfig) return;
        var value = String(state.text.value || '').trim();
        if (!value) { setStatus('Add text before copying a caption.', 'error'); return; }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(value).then(function () { setStatus('Caption text copied.'); }).catch(function () { setStatus('Copy was not available in this browser.', 'error'); });
        else setStatus('Copy was not available in this browser.', 'error');
    }
    function setTransliterationStatus(key, failed) { transliterationStatusKey = key; var status = root.querySelector('[data-card-transliteration-status]'); var retry = root.querySelector('[data-card-transliteration-retry]'); if (status) status.textContent = t(key); if (retry) { retry.hidden = !failed; retry.textContent = t('retryTransliteration'); } }
    // Google's control swaps the typed word a moment after the key is released
    // and fires no event, so the card (driven by `input`) kept the last word in
    // English letters. Re-read the field shortly after each key and announce a
    // change as a normal `input`, as the Card Gallery does.
    function syncSilentConversions(ids) {
        ids.forEach(function (id) {
            var field = document.getElementById(id);
            if (!field || field.dataset.cardSilentSyncBound) return;
            field.dataset.cardSilentSyncBound = 'true';
            var lastSeen = field.value;
            var timers = [];
            field.addEventListener('input', function () { lastSeen = field.value; });
            field.addEventListener('keyup', function () {
                timers.forEach(function (timer) { window.clearTimeout(timer); });
                timers = [350, 900].map(function (delay) {
                    return window.setTimeout(function () {
                        if (field.value !== lastSeen) field.dispatchEvent(new Event('input', { bubbles: true }));
                    }, delay);
                });
            });
        });
    }
    function initialiseTransliteration() {
        var attempt = ++transliterationAttempt;
        setTransliterationStatus('transliterationLoading', false);
        if (!window.google || typeof google.load !== 'function' || typeof google.setOnLoadCallback !== 'function') { setTransliterationStatus('transliterationUnavailable', true); return; }
        var finished = false;
        function fail() { if (attempt === transliterationAttempt && !finished) { finished = true; setTransliterationStatus('transliterationUnavailable', true); } }
        function ready() {
            if (attempt !== transliterationAttempt || finished) return;
            try {
                var options = { sourceLanguage: google.elements.transliteration.LanguageCode.ENGLISH, destinationLanguage: [google.elements.transliteration.LanguageCode.URDU], shortcutKey: 'ctrl+g', transliterationEnabled: true };
                var control = new google.elements.transliteration.TransliterationControl(options);
                control.makeTransliteratable(['cardText', 'cardCanvasEditor', 'cardAttribution']);
                syncSilentConversions(['cardText', 'cardCanvasEditor', 'cardAttribution']);
                window.writeUrduTransliterationControl = control;
                document.dispatchEvent(new CustomEvent('write-urdu:transliteration-ready', { detail: { control: control } }));
                finished = true;
                window.writeUrduTransliterationReady = true;
                setTransliterationStatus('transliterationReady', false);
            } catch (error) { fail(); }
        }
        try { google.load('elements', '1', { packages: 'transliteration' }); google.setOnLoadCallback(ready); } catch (error) { fail(); return; }
        window.setTimeout(fail, 8000);
    }
    function setNested(object, path, value) { if (path.indexOf('background.') === 0 && object.background) delete object.background.pendingLibraryId; var parts = path.split('.'); var target = object; parts.slice(0, -1).forEach(function (part) { target = target[part]; }); target[parts[parts.length - 1]] = value; }
    function getNested(object, path) { return path.split('.').reduce(function (value, part) { return value && value[part]; }, object); }
    function inputValue(element) { if (element.type === 'checkbox') return element.checked; if (element.type === 'range') return Number(element.value); return element.value; }
    function formatBytes(bytes) { return Math.round(bytes / 1024 / 1024 * 10) / 10; }
    function getPreset() { return core.PRESETS.find(function (item) { return item.id === state.presetId; }) || core.PRESETS[0]; }
    function objectTransform(objectId) {
        var transform = state[objectId] && state[objectId].transform ? state[objectId].transform : core.defaultTransform(getPreset(), objectId);
        // Until the writer moves or resizes the text, keep it inside the area a
        // designer background leaves clear of artwork, in every canvas size.
        var safe = state.background.type === 'image' ? safeAreaInsets(state.background.safeArea) : null;
        if (!safe || transform.positionCustomized || transform.widthCustomized) return transform;
        if (objectId === 'attribution') {
            // The credit line sits at the bottom of the same artwork-free area (WU-UXR-002 Slice D, CARD-UX-006).
            var height = transform.height == null ? 64 / getPreset().height : transform.height;
            return Object.assign({}, transform, { x: safe.left, y: Math.max(safe.top, 1 - safe.bottom - height), width: 1 - safe.left - safe.right });
        }
        if (objectId !== 'text') return transform;
        return Object.assign({}, transform, { x: safe.left, y: safe.top, width: 1 - safe.left - safe.right, height: 1 - safe.top - safe.bottom });
    }
    function safeAreaInsets(area) {
        if (!area || typeof area !== 'object') return null;
        var insets = {};
        var valid = ['top', 'right', 'bottom', 'left'].every(function (side) { var value = Number(area[side]); insets[side] = value; return isFinite(value) && value >= 0 && value < .45; });
        return valid ? insets : null;
    }
    function objectRect(objectId) { return core.transformToRect(objectTransform(objectId), getPreset(), objectId); }
    function setObjectRect(objectId, rect, flags) {
        var preset = getPreset(); var object = state[objectId]; if (!object) return;
        var transform = core.rectToTransform(rect, preset, object.transform, objectId);
        if (flags && flags.widthCustomized) transform.widthCustomized = true;
        if (flags && flags.positionCustomized === false) transform.positionCustomized = false;
        object.transform = transform;
    }
    function getObjectLabel(objectId) { return objectId === 'attribution' ? (locale === 'ur' ? 'مصنف یا ماخذ' : 'Author/source') : (locale === 'ur' ? 'مرکزی متن' : 'Main text'); }
    function activeObjectValue(objectId) { return objectId === 'attribution' ? String(state.attribution.value || '') : String(state.text.value || ''); }

    function openDb() {
        if (dbPromise) return dbPromise;
        if (!window.indexedDB) return Promise.reject(new Error('IndexedDB unavailable'));
        dbPromise = new Promise(function (resolve, reject) {
            var request = indexedDB.open(DB_NAME, DB_VERSION);
            request.onupgradeneeded = function () { var db = request.result; if (!db.objectStoreNames.contains('projects')) { var projects = db.createObjectStore('projects', { keyPath: 'id' }); projects.createIndex('updatedAt', 'updatedAt'); } if (!db.objectStoreNames.contains('assets')) { var assets = db.createObjectStore('assets', { keyPath: 'id' }); assets.createIndex('projectId', 'projectId'); } };
            request.onsuccess = function () { resolve(request.result); };
            request.onerror = function () { reject(request.error || new Error('Database unavailable')); };
        });
        return dbPromise;
    }
    function dbPut(storeName, value) { return openDb().then(function (db) { return new Promise(function (resolve, reject) { var tx = db.transaction(storeName, 'readwrite'); tx.objectStore(storeName).put(value); tx.oncomplete = resolve; tx.onerror = function () { reject(tx.error); }; }); }); }
    function dbGetLatest() { return openDb().then(function (db) { return new Promise(function (resolve, reject) { var tx = db.transaction('projects', 'readonly'); var request = tx.objectStore('projects').index('updatedAt').openCursor(null, 'prev'); request.onsuccess = function () { var cursor = request.result; if (!cursor) { resolve(null); return; } var value = cursor.value; if ((value.scope || 'card-studio') === (socialConfig ? socialConfig.id : 'card-studio')) resolve(value); else { cursor.continue(); } }; request.onerror = function () { reject(request.error); }; }); }); }
    function scopeId() { return socialConfig ? socialConfig.id : 'card-studio'; }
    function dbGetProject(id) { return openDb().then(function (db) { return new Promise(function (resolve, reject) { var request = db.transaction('projects', 'readonly').objectStore('projects').get(id); request.onsuccess = function () { resolve(request.result || null); }; request.onerror = function () { reject(request.error); }; }); }); }
    // Newest first, this scope only. Thumbnails stay in the record and never enter the live project.
    function dbListRecent(limit) { return openDb().then(function (db) { return new Promise(function (resolve, reject) { var items = []; var request = db.transaction('projects', 'readonly').objectStore('projects').index('updatedAt').openCursor(null, 'prev'); request.onsuccess = function () { var cursor = request.result; if (!cursor || items.length >= limit) { resolve(items); return; } var value = cursor.value; if ((value.scope || 'card-studio') === scopeId()) items.push({ id: value.id, name: value.name, excerpt: excerpt(value.text && value.text.value), thumbnail: typeof value.thumbnail === 'string' ? value.thumbnail : '', updatedAt: value.updatedAt }); cursor.continue(); }; request.onerror = function () { reject(request.error); }; }); }); }
    // Keep the newest RECENT_LIMIT cards per scope; delete older cards and their background images.
    function dbPrune() { return openDb().then(function (db) { return new Promise(function (resolve) { var tx = db.transaction(['projects', 'assets'], 'readwrite'); var projects = tx.objectStore('projects'); var assets = tx.objectStore('assets'); var kept = 0; var request = projects.index('updatedAt').openCursor(null, 'prev'); request.onsuccess = function () { var cursor = request.result; if (!cursor) return; var value = cursor.value; if ((value.scope || 'card-studio') === scopeId() && value.id !== state.id && ++kept >= RECENT_LIMIT) { var projectId = value.id; cursor.delete(); assets.index('projectId').openCursor(IDBKeyRange.only(projectId)).onsuccess = function (event) { var assetCursor = event.target.result; if (assetCursor) { assetCursor.delete(); assetCursor.continue(); } }; } cursor.continue(); }; tx.oncomplete = resolve; tx.onerror = function () { resolve(); }; tx.onabort = function () { resolve(); }; }); }); }
    function dbGetAsset(id) { return id ? openDb().then(function (db) { return new Promise(function (resolve, reject) { var request = db.transaction('assets', 'readonly').objectStore('assets').get(id); request.onsuccess = function () { resolve(request.result || null); }; request.onerror = function () { reject(request.error); }; }); }) : Promise.resolve(null); }

    function readIncoming() { try { var raw = sessionStorage.getItem(incomingKey); if (!raw) return null; sessionStorage.removeItem(incomingKey); var value = JSON.parse(raw); if (value && typeof value.source === 'string') incomingSource = value.source; return value && typeof value.text === 'string' ? value.text : null; } catch (error) { return null; } }
    function pendingHandoffSource() {
        try { var envelope = JSON.parse(sessionStorage.getItem(HANDOFF_KEY) || 'null'); return envelope && envelope.source && typeof envelope.source.workspace === 'string' ? envelope.source.workspace : ''; } catch (error) { return ''; }
    }
    function writerRoute() {
        var route = WRITER_ROUTES[incomingSource] || WRITER_ROUTES[pendingHandoffSource()];
        if (!route) return null;
        var routes = window.WriteUrduLocaleRoute;
        var parsed = routes && typeof routes.parse === 'function' ? routes.parse(window.location.pathname || '/') : null;
        var localized = parsed && parsed.locale === 'ur' && typeof routes.href === 'function' ? routes.href(route, 'ur') : null;
        return localized || route;
    }
    function bindBack() {
        var back = root.querySelector('[data-card-action="back"]');
        if (!back) return;
        if (nameArtMode) { back.addEventListener('click', function () { window.location.href = '/'; }); return; }
        var route = writerRoute();
        back.hidden = !route;
        if (route) back.addEventListener('click', function () { window.location.href = route; });
    }
    function readTemplateSelection() {
        if (!templateLibrary) return null;
        try {
            var slug = new URLSearchParams(window.location.search || '').get('template');
            return slug ? templateLibrary.getTemplateBySlug(slug) : null;
        } catch (error) { return null; }
    }
    function readLocalProject() { try { var raw = localStorage.getItem(projectKey); return raw ? core.normalizeCardProject(JSON.parse(raw)) : null; } catch (error) { return null; } }
    // Autosave reports in its own quiet indicator, so it never replaces an error in [data-card-status].
    function setSaveState(key) { saveStateKey = key || ''; var target = root.querySelector('[data-card-save-indicator]'); if (target) target.textContent = saveStateKey ? t(saveStateKey) : ''; }
    // A 160 px JPEG for Recent cards (≤ 12 KB). A tainted or blank canvas gives no thumbnail.
    function thumbnail() {
        try {
            if (!canvas.width || !canvas.height) return '';
            var small = document.createElement('canvas'); small.width = 160; small.height = Math.max(1, Math.round(canvas.height * 160 / canvas.width));
            small.getContext('2d').drawImage(canvas, 0, 0, small.width, small.height);
            var url = small.toDataURL('image/jpeg', .6);
            return url.length <= 12 * 1024 ? url : '';
        } catch (error) { return ''; }
    }
    function saveProject() {
        savePending = false; window.clearTimeout(saveTimer);
        state.updatedAt = new Date().toISOString();
        var serializable = JSON.parse(JSON.stringify(state));
        serializable.scope = scopeId();
        var image = thumbnail(); if (image) serializable.thumbnail = image;
        dbPut('projects', serializable).then(function () { setSaveState('saved'); return dbPrune(); }).then(renderRecent).catch(function () { try { localStorage.setItem(projectKey, JSON.stringify(serializable)); setSaveState('saved'); } catch (error) { setSaveState(''); if (!storageWarningShown) { storageWarningShown = true; setStatus(t('storageUnavailable'), 'error'); } } });
    }
    function scheduleSave() { window.clearTimeout(saveTimer); savePending = true; setSaveState('saving'); saveTimer = window.setTimeout(saveProject, 700); }
    function flushSave() { if (savePending) saveProject(); }

    // "Has user work": real text (not empty, the placeholder or a sample), an uploaded image, or edits saved after creation.
    function isPlaceholderText(value) {
        var text = String(value || '').trim(); if (!text || text === String(core.DEFAULT_TEXT || '').trim()) return true;
        var samples = core.SAMPLE_TEXTS || {}; return Object.keys(samples).some(function (key) { return String(samples[key] || '').trim() === text; });
    }
    function hasUserWork(project) {
        project = project || state; if (!project) return false;
        if (!isPlaceholderText(project.text && project.text.value)) return true;
        if (project.background && project.background.imageAssetId) return true;
        var created = Date.parse(project.createdAt || ''), updated = Date.parse(project.updatedAt || '');
        return isFinite(created) && isFinite(updated) && updated > created + 2000;
    }
    function freshProject() { return socialConfig && social.applyDefaults ? social.applyDefaults(core, core.createDefaultCardProject(''), socialConfig.id) : core.createDefaultCardProject(''); }
    function clearAsset() { currentAsset = null; currentAssetId = null; if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl); currentObjectUrl = null; }
    function clearHistory() { historyPending = null; window.clearTimeout(historyTimer); var api = window.WriteUrduCardStudioInteractionApi; if (api && api.clearHistory) api.clearHistory(); }

    // --- Undo for every edit (WU-UXR-002 Slice G, CARD-UX-018) ------------------------------------------
    // Panel fields record one undo step per gesture: typing is grouped until a pause or blur, a slider until
    // it is let go, and a multi-field change (a designer background) is one batch.
    var historyPending = null;
    var historyTimer = 0;
    var historyBatchDepth = 0;
    var historyBatchBefore = null;
    function snapshotState() { return JSON.parse(JSON.stringify(state)); }
    function commitHistory(before) { var api = window.WriteUrduCardStudioInteractionApi; if (before && api && api.recordHistory) api.recordHistory(before); }
    function noteFieldEdit(element) {
        if (historyBatchDepth) return;
        if (!historyPending) historyPending = snapshotState();
        window.clearTimeout(historyTimer);
        var typing = element && (element.tagName === 'TEXTAREA' || element.type === 'text');
        historyTimer = window.setTimeout(flushHistory, typing ? 1000 : 600);
    }
    function flushHistory() { window.clearTimeout(historyTimer); var before = historyPending; historyPending = null; commitHistory(before); }
    function beginHistoryBatch() { flushHistory(); if (!historyBatchDepth) historyBatchBefore = snapshotState(); historyBatchDepth += 1; }
    function endHistoryBatch() { if (!historyBatchDepth) return; historyBatchDepth -= 1; if (!historyBatchDepth) { var before = historyBatchBefore; historyBatchBefore = null; commitHistory(before); } }

    // The fit warning matches the state: with auto-fit on, the text did not fit even at the smallest readable
    // size; with auto-fit off, auto-fit is the fix (WU-UXR-002 Slice K, CARD-UX-028).
    function syncFitWarning() {
        var warning = root.querySelector('[data-card-text-warning]');
        if (!warning) return;
        var layout = currentLayouts && currentLayouts.text;
        var tooLong = Boolean(layout && layout.overflow) || String(state.text.value || '').length > 350;
        warning.hidden = !tooLong;
        if (tooLong) warning.textContent = t(state.text.fontMode === 'auto' ? 'fitWarningAuto' : 'fitWarning');
    }

    // A template restyles the text; the person's own photo stays, with an offer to use the template's background
    // instead (CARD-UX-019). Designer backgrounds (they carry a safe area) are replaced as before.
    function applyTemplateChoice(templateId, options) {
        options = options || {};
        flushHistory();
        var before = snapshotState();
        var keepPhoto = !options.full && core.hasUserPhoto(state);
        userChanged = true;
        // applyTemplate changes the project it is given, so keep the photo from the snapshot.
        state = keepPhoto ? core.keepUserPhoto(before, core.applyTemplate(state, templateId)) : core.applyTemplate(state, templateId);
        delete state.libraryTemplateId; syncControls(); requestRender(); scheduleSave();
        commitHistory(before);
        if (keepPhoto) statusAction(t('templatePhotoKept'), t('useTemplateBackground'), 'data-card-template-background', function () { applyTemplateChoice(templateId, { full: true }); });
    }

    // A status line with one action button (Undo after Reset, Use template background), removed after a while.
    function statusAction(message, label, marker, handler, ms) {
        setStatus(message);
        var target = root.querySelector('[data-card-status]');
        if (!target) return;
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'card-studio-status-action';
        button.setAttribute(marker, '');
        button.textContent = label;
        button.addEventListener('click', function () { button.remove(); handler(); });
        target.appendChild(document.createTextNode(' '));
        target.appendChild(button);
        window.setTimeout(function () { button.remove(); }, ms || 8000);
    }

    // Each upload gets its own stored image, so undo can bring an earlier photo back. Keep a few per card.
    var ASSETS_PER_CARD = 6;
    var currentAssetId = null;
    function newAssetId() { return state.id + '_image_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
    function pruneCardAssets(projectId, keepId) {
        return openDb().then(function (db) { return new Promise(function (resolve) {
            var tx = db.transaction('assets', 'readwrite'); var store = tx.objectStore('assets'); var found = [];
            store.index('projectId').openCursor(IDBKeyRange.only(projectId)).onsuccess = function (event) {
                var cursor = event.target.result;
                if (cursor) { found.push({ id: cursor.value.id, at: String(cursor.value.updatedAt || '') }); cursor.continue(); return; }
                found.sort(function (a, b) { return b.at.localeCompare(a.at); }).slice(ASSETS_PER_CARD).forEach(function (item) { if (item.id !== keepId) store.delete(item.id); });
            };
            tx.oncomplete = resolve; tx.onerror = function () { resolve(); }; tx.onabort = function () { resolve(); };
        }); }).catch(function () {});
    }
    // After undo/redo or opening a card, show the photo that state refers to.
    function syncAssetToState() {
        var wanted = state.background.type === 'image' ? state.background.imageAssetId : null;
        if (!wanted || wanted === currentAssetId) return;
        restoreAsset();
    }

    // Text on an uploaded photo starts readable: pick light or dark text from the photo under the text box,
    // and the lightest overlay that gives 4.5:1 (CARD-UX-020). Only while the person has not chosen a colour.
    var textColorChosen = false;
    function channelLuminance(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    function rgbLuminance(rgb) { return 0.2126 * channelLuminance(rgb[0]) + 0.7152 * channelLuminance(rgb[1]) + 0.0722 * channelLuminance(rgb[2]); }
    function hexRgb(hex) { var v = String(hex || '').replace('#', ''); if (v.length === 3) v = v.replace(/./g, '$&$&'); return [0, 2, 4].map(function (i) { return parseInt(v.slice(i, i + 2), 16) || 0; }); }
    function contrastRatio(a, b) { var la = rgbLuminance(a), lb = rgbLuminance(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
    function photoColourUnderText(image) {
        try {
            var preset = getPreset(); var scale = 64 / preset.width;
            var small = document.createElement('canvas'); small.width = 64; small.height = Math.max(1, Math.round(preset.height * scale));
            var ctx = small.getContext('2d');
            var placement = core.calculateImagePlacement({ width: image.naturalWidth, height: image.naturalHeight }, preset, state.background.fit, state.background.positionX, state.background.positionY);
            ctx.drawImage(image, placement.x * scale, placement.y * scale, placement.width * scale, placement.height * scale);
            var rect = objectRect('text');
            var x = Math.max(0, Math.floor(rect.x * scale)), y = Math.max(0, Math.floor(rect.y * scale));
            var w = Math.max(1, Math.min(small.width - x, Math.ceil(rect.width * scale))), h = Math.max(1, Math.min(small.height - y, Math.ceil(rect.height * scale)));
            var data = ctx.getImageData(x, y, w, h).data; var sum = [0, 0, 0]; var count = 0;
            for (var i = 0; i < data.length; i += 4) { sum[0] += data[i]; sum[1] += data[i + 1]; sum[2] += data[i + 2]; count += 1; }
            return count ? sum.map(function (s) { return s / count; }) : null;
        } catch (error) { return null; }
    }
    function makePhotoTextReadable(image) {
        if (textColorChosen) return;
        var photo = photoColourUnderText(image);
        if (!photo) return;
        var dark = rgbLuminance(photo) < 0.45;
        var textColour = dark ? '#ffffff' : '#1f2937';
        var overlay = dark ? '#000000' : '#ffffff';
        var overlayRgb = hexRgb(overlay); var textRgb = hexRgb(textColour);
        // Canvas blends in sRGB, so blend the same way when checking contrast.
        var amount = Math.max(Number(state.background.overlayOpacity) || 0, dark ? 0.28 : 0.18);
        for (; amount < 0.8; amount += 0.02) {
            var behind = photo.map(function (c, i) { return c * (1 - amount) + overlayRgb[i] * amount; });
            if (contrastRatio(textRgb, behind) >= 4.5) break;
        }
        state.text.color = textColour;
        state.attribution.color = textColour;
        state.background.overlayColor = overlay;
        state.background.overlayOpacity = Math.round(Math.min(0.8, amount) * 100) / 100;
    }
    var forkNoticeShown = false;
    function announceFork() { forkNoticeShown = true; setStatus(t('forked')); }
    // The hand-off's own messages (e.g. the designer background) arrive later; say where the old card went last.
    function repeatForkNotice() { if (forkNoticeShown) setStatus(t('forked')); }
    // Save the current card under its own id, then continue on a new card so a hand-off never overwrites it.
    function forkProject(options) {
        options = options || {};
        if (window.WriteUrduCardStudioInteractionApi && window.WriteUrduCardStudioInteractionApi.commit) window.WriteUrduCardStudioInteractionApi.commit();
        flushSave();
        var previousId = state.id;
        state = freshProject();
        if (!options.keepAsset) clearAsset();
        userChanged = true; startedFresh = true;
        clearHistory(); syncControls(); requestRender(); announceFork(); renderRecent();
        return previousId;
    }
    function fromRecord(record) { var project = JSON.parse(JSON.stringify(record)); delete project.thumbnail; return core.normalizeCardProject(project); }
    function openProject(id) {
        if (!id || id === state.id) return Promise.resolve(false);
        if (window.WriteUrduCardStudioInteractionApi && window.WriteUrduCardStudioInteractionApi.commit) window.WriteUrduCardStudioInteractionApi.commit();
        flushSave();
        return dbGetProject(id).then(function (record) {
            if (!record) return false;
            clearAsset(); replaceState(fromRecord(record), { save: false }); clearHistory(); restoreAsset(); syncControls(); setSaveState('saved'); renderRecent();
            return true;
        }).catch(function () { return false; });
    }
    function excerpt(value) { var text = String(value || '').replace(/\s+/g, ' ').trim(); return text.length > 48 ? text.slice(0, 47) + '…' : text; }
    function renderRecent() {
        var section = root.querySelector('[data-card-recent]'); var list = section && section.querySelector('[data-card-recent-list]');
        if (!list) return Promise.resolve();
        return dbListRecent(RECENT_LIMIT).then(function (items) {
            if (!items.some(function (item) { return item.id === state.id; })) items.unshift({ id: state.id, excerpt: excerpt(state.text.value), thumbnail: '' });
            list.textContent = '';
            items.forEach(function (item) {
                var current = item.id === state.id;
                var entry = document.createElement('li'); var button = document.createElement('button');
                button.type = 'button'; button.className = 'card-studio-recent-item' + (current ? ' is-current' : ''); button.dataset.cardRecentOpen = item.id;
                if (current) button.setAttribute('aria-current', 'true');
                if (item.thumbnail) { var image = document.createElement('img'); image.src = item.thumbnail; image.alt = ''; image.width = 64; button.appendChild(image); }
                var text = document.createElement('span'); text.className = 'card-studio-recent-excerpt'; text.dir = 'auto'; text.textContent = item.excerpt || t('recentEmpty'); button.appendChild(text);
                var label = document.createElement('span'); label.className = 'card-studio-recent-label'; label.textContent = current ? t('recentCurrent') : t('recentOpen'); button.appendChild(label);
                button.addEventListener('click', function () { openProject(item.id); });
                entry.appendChild(button); list.appendChild(entry);
            });
            section.hidden = items.length < 2;
        }).catch(function () { section.hidden = true; });
    }
    // A hand-off waiting in sessionStorage means this visit starts a new card (the adapter applies it after start-up).
    function pendingHandoff() {
        try { var raw = sessionStorage.getItem(HANDOFF_KEY); if (!raw) return false; var envelope = JSON.parse(raw); return Boolean(envelope && (!envelope.expiresAt || Number(envelope.expiresAt) > Date.now())); } catch (error) { return false; }
    }

    function applyLocale() {
        locale = window.WriteUrduLocale && window.WriteUrduLocale.get ? window.WriteUrduLocale.get() : 'en';
        root.querySelectorAll('[data-card-i18n]').forEach(function (element) {
            var label = t(element.getAttribute('data-card-i18n'));
            var textNode = Array.prototype.find.call(element.childNodes, function (node) { return node.nodeType === 3; });
            if (textNode) textNode.nodeValue = label;
            else element.textContent = label;
        });
        document.documentElement.lang = locale === 'ur' ? 'ur' : 'en';
        document.documentElement.dir = locale === 'ur' ? 'rtl' : 'ltr';
        // A status shown before the page language was known (the privacy note for a returning card) follows the language.
        var statusNode = root.querySelector('[data-card-status]');
        if (statusNode) ['privacy', 'saved'].forEach(function (key) {
            if (statusNode.textContent && (statusNode.textContent === copy.en[key] || statusNode.textContent === copy.ur[key])) statusNode.textContent = t(key);
        });
        root.querySelector('[data-card-character-help]').firstElementChild.textContent = t('characters', String(state.text.value || '').length);
        var names = copy[locale] && copy[locale].templateNames;
        root.querySelector('[data-card-templates]').querySelectorAll('[data-card-template]').forEach(function (button) { var item = core.TEMPLATES.find(function (template) { return template.id === button.dataset.cardTemplate; }); if (item) button.textContent = names && names[item.id] || item.name; });
        setSaveState(saveStateKey);
        var makerAuthor = root.querySelector('[data-social-author-label]'); if (makerAuthor) makerAuthor.textContent = t('makerAuthor');
        var makerShow = root.querySelector('[data-social-author-check]'); if (makerShow) makerShow.textContent = t('makerShowAuthor');
        var transliterationStatus = root.querySelector('[data-card-transliteration-status]'); if (transliterationStatus) transliterationStatus.textContent = t(transliterationStatusKey); var retry = root.querySelector('[data-card-transliteration-retry]'); if (retry) retry.textContent = t('retryTransliteration');
        var tooltipCopy = copy[locale] && copy[locale].tooltips || copy.en.tooltips;
        root.querySelectorAll('[data-card-tooltip]').forEach(function (button) { var label = tooltipCopy[button.getAttribute('data-card-tooltip')]; var labelElement = button.querySelector('[data-card-i18n]'); if (label) { button.title = label; button.setAttribute('aria-label', labelElement ? t(labelElement.getAttribute('data-card-i18n')) : label); } });
        syncLibraryTemplateBadge();
    }

    function syncLibraryTemplateBadge() {
        var badge = root.querySelector('[data-card-library-template]');
        var panel = root.querySelector('[data-card-library-design]');
        if (!badge) return;
        var selected = templateLibrary && state.libraryTemplateId && Array.isArray(templateLibrary.TEMPLATES)
            ? templateLibrary.TEMPLATES.find(function (template) { return template.id === state.libraryTemplateId; })
            : null;
        badge.hidden = !selected;
        badge.textContent = selected ? t('templateFrom') + selected.name + (locale === 'ur' && selected.nameUrdu ? ' · ' + selected.nameUrdu : '') : '';
        if (selected) badge.setAttribute('aria-label', badge.textContent);
        else badge.removeAttribute('aria-label');
        if (panel) {
            panel.hidden = !selected;
            if (selected) {
                var name = panel.querySelector('[data-card-library-design-name]');
                var meta = panel.querySelector('[data-card-library-design-meta]');
                var swatch = panel.querySelector('[data-card-library-design-swatch]');
                if (name) name.textContent = locale === 'ur' && selected.nameUrdu ? selected.nameUrdu : selected.name;
                if (meta) meta.textContent = t('templateApplied') + ' · ' + selected.canvas.width + ' × ' + selected.canvas.height;
                if (swatch) { swatch.style.backgroundColor = selected.canvas.backgroundColor; swatch.style.borderColor = selected.style && selected.style.accent || '#147a49'; }
            }
        }
    }

    function fillOptions() {
        var preset = document.getElementById('cardPreset');
        core.PRESETS.forEach(function (item) { var option = document.createElement('option'); option.value = item.id; option.textContent = item.name + ' · ' + item.width + ' × ' + item.height; preset.appendChild(option); });
        var gradient = document.getElementById('cardGradient');
        core.GRADIENTS.forEach(function (item) { var option = document.createElement('option'); option.value = item.id; option.textContent = item.name; gradient.appendChild(option); });
        var templates = root.querySelector('[data-card-templates]');
        core.TEMPLATES.forEach(function (item) { var button = document.createElement('button'); button.type = 'button'; button.className = 'card-template'; button.dataset.template = item.id; button.dataset.cardTemplate = item.id; button.setAttribute('aria-pressed', 'false'); button.textContent = item.name; button.addEventListener('click', function () { if (window.WriteUrduCardStudioInteractionApi && window.WriteUrduCardStudioInteractionApi.commit) window.WriteUrduCardStudioInteractionApi.commit(); applyTemplateChoice(item.id); }); templates.appendChild(button); });
    }

    function syncControls() {
        document.getElementById('cardPreset').value = state.presetId;
        document.getElementById('cardGradient').value = state.background.gradientId || core.GRADIENTS[0].id;
        root.querySelectorAll('[data-card-field]').forEach(function (element) { var value = getNested(state, element.dataset.cardField); if (element.type === 'checkbox') element.checked = Boolean(value); else if (value != null) element.value = value; });
        var emphasisBox = root.querySelector('[data-card-emphasis]'); if (emphasisBox) emphasisBox.checked = state.text.emphasis === 'first-line';
        var auto = root.querySelector('[data-card-font-auto]'); auto.checked = state.text.fontMode === 'auto'; document.getElementById('cardFontSize').disabled = auto.checked;
        root.querySelector('[data-card-font-size-value]').textContent = Math.round(state.text.fontSize) + ' px'; root.querySelector('[data-card-line-height-value]').textContent = Number(state.text.lineHeight).toFixed(2); root.querySelector('[data-card-overlay-value]').textContent = Math.round(state.background.overlayOpacity * 100) + '%';
        root.querySelector('[data-card-character-help]').firstElementChild.textContent = t('characters', String(state.text.value || '').length);
        root.querySelector('[data-card-templates]').querySelectorAll('[data-card-template]').forEach(function (button) { button.setAttribute('aria-pressed', String(!state.libraryTemplateId && button.dataset.cardTemplate === state.templateId)); });
        root.querySelector('[data-card-background-solid]').hidden = state.background.type !== 'solid'; root.querySelector('[data-card-background-gradient]').hidden = state.background.type !== 'gradient'; root.querySelectorAll('[data-card-background-image]').forEach(function (element) { element.hidden = state.background.type !== 'image'; });
        syncFitWarning();
        applyLocale();
        syncEmptyStateGuidance();
        syncSocialControls();
    }

    function syncEmptyStateGuidance() {
        var value = String(state.text.value || '').trim();
        var cue = root.querySelector('[data-card-empty-cue]');
        root.dataset.cardEmptyState = value ? 'false' : 'true';
        var isDefaultSample = value === String(core.DEFAULT_TEXT || '').trim();
        if (cue) cue.hidden = emptyCueDismissed || (Boolean(value) && !isDefaultSample);
    }

    /*
     * Canvas does not trigger a web-font download just because ctx.font uses a
     * family name. Ask the Font Loading API for every family used by the
     * project before measuring or drawing.  The normalizer also keeps old
     * projects that stored "Scheherazade" compatible with the hosted
     * "Scheherazade New" family.
     */
    function ensureFont(fontFamily, size) {
        var family = core.normalizeFontFamily ? core.normalizeFontFamily(fontFamily, 'Noto Nastaliq Urdu') : String(fontFamily || 'Noto Nastaliq Urdu');
        var fontSize = Math.max(1, Number(size) || 16);
        if (!document.fonts || !document.fonts.load) return Promise.resolve(family);
        return document.fonts.load(fontSize + 'px "' + family + '"')
            .then(function () { return document.fonts.ready ? document.fonts.ready.then(function () { return family; }) : family; })
            .catch(function () { return family; });
    }

    function ensureProjectFonts() {
        var requests = [ensureFont(state.text.fontFamily, state.text.fontSize)];
        var attribution = state.attribution;
        if (attribution && attribution.enabled && String(attribution.value || '').trim()) {
            var attributionSize = Math.max(16, Math.round(Number(state.text.fontSize || 64) * (Number(attribution.fontSizeRatio) || .44)));
            requests.push(ensureFont(attribution.fontFamily, attributionSize));
        }
        return Promise.all(requests);
    }
    function gradientFor(id, width, height) { var gradient = core.GRADIENTS.find(function (item) { return item.id === id; }) || core.GRADIENTS[0]; var angle = (gradient.angle - 90) * Math.PI / 180; var x = Math.cos(angle) * width, y = Math.sin(angle) * height; var canvasGradient = ctx.createLinearGradient(width / 2 - x / 2, height / 2 - y / 2, width / 2 + x / 2, height / 2 + y / 2); gradient.stops.forEach(function (stop) { canvasGradient.addColorStop(stop.offset, stop.color); }); return canvasGradient; }
    function shadowFor(id) { return id === 'strong' ? { color: 'rgba(0,0,0,.55)', blur: 16, y: 5 } : id === 'soft' ? { color: 'rgba(0,0,0,.3)', blur: 10, y: 3 } : null; }
    function drawPetalFlower(x, y, radius, petals, petalColor, centreColor, rotation) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rotation || 0); ctx.globalAlpha = .84; ctx.fillStyle = petalColor;
        for (var i = 0; i < petals; i += 1) { ctx.save(); ctx.rotate((Math.PI * 2 * i) / petals); ctx.beginPath(); ctx.ellipse(0, -radius * .62, radius * .22, radius * .62, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        ctx.globalAlpha = 1; ctx.fillStyle = centreColor; ctx.beginPath(); ctx.arc(0, 0, radius * .22, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    function drawLeaf(x, y, length, angle, color) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.fillStyle = color; ctx.globalAlpha = .78; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(length * .52, -length * .2, length * .95, -length * .08, length, 0); ctx.bezierCurveTo(length * .72, length * .25, length * .22, length * .25, 0, 0); ctx.fill(); ctx.restore();
    }
    function drawMandala(x, y, radius, colour, accent) {
        ctx.save(); ctx.translate(x, y); ctx.globalAlpha = .24; ctx.strokeStyle = colour; ctx.lineWidth = Math.max(2, radius * .018); ctx.fillStyle = accent;
        for (var ring = 0; ring < 3; ring += 1) { var ringRadius = radius * (.38 + ring * .28); ctx.beginPath(); ctx.arc(0, 0, ringRadius, 0, Math.PI * 2); ctx.stroke(); for (var i = 0; i < 12; i += 1) { ctx.save(); ctx.rotate(i * Math.PI / 6); ctx.beginPath(); ctx.ellipse(0, -ringRadius, radius * .045, radius * .12, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } }
        ctx.globalAlpha = .38; ctx.beginPath(); ctx.arc(0, 0, radius * .14, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    function drawPaperLines(preset, minSide, colour) {
        ctx.save(); ctx.globalAlpha = .16; ctx.strokeStyle = colour; ctx.lineWidth = Math.max(1, minSide * .002);
        for (var y = preset.marginY * 1.15; y < preset.height - preset.marginY * .8; y += minSide * .075) { ctx.beginPath(); ctx.moveTo(preset.marginX * .7, y); ctx.lineTo(preset.width - preset.marginX * .7, y); ctx.stroke(); }
        ctx.globalAlpha = .3; ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(preset.width - preset.marginX * .72, 0); ctx.lineTo(preset.width, 0); ctx.lineTo(preset.width, preset.marginY * .72); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    function drawNightSky(preset, minSide, accent) {
        ctx.save(); ctx.globalAlpha = .68; ctx.fillStyle = accent;
        [[.16, .2, .012], [.82, .18, .009], [.25, .75, .008], [.76, .72, .012], [.62, .3, .006], [.4, .14, .006]].forEach(function (star) { ctx.beginPath(); ctx.arc(preset.width * star[0], preset.height * star[1], minSide * star[2], 0, Math.PI * 2); ctx.fill(); });
        ctx.globalAlpha = .18; ctx.beginPath(); ctx.arc(preset.width - preset.marginX * .85, preset.marginY * .9, minSide * .09, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = .9; ctx.fillStyle = preset.width > preset.height ? '#0f172a' : '#101d35'; ctx.beginPath(); ctx.arc(preset.width - preset.marginX * .8 + minSide * .035, preset.marginY * .87, minSide * .08, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    function drawCleanFrame(preset, minSide, accent) {
        ctx.save(); ctx.globalAlpha = .18; ctx.fillStyle = accent; var size = minSide * .085;
        ctx.fillRect(preset.marginX * .5, preset.marginY * .5, size, Math.max(3, minSide * .008)); ctx.fillRect(preset.marginX * .5, preset.marginY * .5, Math.max(3, minSide * .008), size);
        ctx.fillRect(preset.width - preset.marginX * .5 - size, preset.height - preset.marginY * .5 - Math.max(3, minSide * .008), size, Math.max(3, minSide * .008)); ctx.fillRect(preset.width - preset.marginX * .5 - Math.max(3, minSide * .008), preset.height - preset.marginY * .5 - size, Math.max(3, minSide * .008), size); ctx.restore();
    }
    function drawEmeraldGlow(preset, minSide, accent) {
        ctx.save(); var glow = ctx.createRadialGradient(preset.width * .1, preset.height * .1, 0, preset.width * .1, preset.height * .1, minSide * .42); glow.addColorStop(0, accent + '66'); glow.addColorStop(1, accent + '00'); ctx.fillStyle = glow; ctx.fillRect(0, 0, preset.width, preset.height); ctx.globalAlpha = .18; ctx.strokeStyle = accent; ctx.lineWidth = Math.max(2, minSide * .012); ctx.beginPath(); ctx.arc(preset.width - preset.marginX * .55, preset.height - preset.marginY * .55, minSide * .12, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    function drawPhotoBands(preset, minSide, accent) {
        ctx.save(); ctx.globalAlpha = .12; ctx.fillStyle = accent; ctx.translate(preset.width * .5, preset.height * .5); ctx.rotate(-.18); ctx.fillRect(-preset.width * .58, -minSide * .12, preset.width * 1.16, minSide * .035); ctx.fillRect(-preset.width * .58, minSide * .12, preset.width * 1.16, minSide * .018); ctx.restore();
    }
    function drawEducationDetails(preset, minSide, accent) {
        ctx.save(); ctx.globalAlpha = .18; ctx.fillStyle = accent; ctx.fillRect(preset.width - preset.marginX * .78, 0, preset.marginX * .78, preset.height); ctx.globalAlpha = .28; ctx.strokeStyle = accent; ctx.lineWidth = Math.max(2, minSide * .004);
        for (var row = 0; row < 4; row += 1) { var y = preset.marginY * (1.35 + row * .55); ctx.beginPath(); ctx.moveTo(preset.marginX * .7, y); ctx.lineTo(preset.width - preset.marginX * 1.15, y); ctx.stroke(); }
        ctx.globalAlpha = .72; ctx.fillStyle = accent; for (var i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.arc(preset.width - preset.marginX * .38, preset.marginY * (1.2 + i * .55), minSide * .018, 0, Math.PI * 2); ctx.fill(); } ctx.restore();
    }
    function drawMotif(motif, preset, minSide) {
        if (motif === 'sunflower') { drawPetalFlower(preset.marginX * .8, preset.marginY * .7, minSide * .14, 12, '#efc235', '#9b6819', -.2); drawPetalFlower(preset.width - preset.marginX * .72, preset.height - preset.marginY * .64, minSide * .105, 10, '#e6b629', '#9b6819', .2); drawLeaf(preset.marginX * .9, preset.marginY * 1.05, minSide * .2, .4, '#78a15b'); drawLeaf(preset.width - preset.marginX * .75, preset.height - preset.marginY * .95, minSide * .18, 3.6, '#78a15b'); }
        if (motif === 'mandala') { drawMandala(preset.width / 2, preset.height / 2, minSide * .43, '#5c4214', '#fff0a8'); drawPetalFlower(preset.marginX * .62, preset.marginY * .62, minSide * .07, 8, '#fff0a8', '#8a6418', 0); }
        if (motif === 'botanical') { var leaf = '#4e8a59'; drawLeaf(preset.marginX * .55, preset.marginY * .55, minSide * .24, .2, leaf); drawLeaf(preset.marginX * .7, preset.marginY * .82, minSide * .2, .65, leaf); drawLeaf(preset.width - preset.marginX * .58, preset.height - preset.marginY * .62, minSide * .25, 3.35, leaf); drawLeaf(preset.width - preset.marginX * .78, preset.height - preset.marginY * .8, minSide * .18, 3.75, leaf); drawPetalFlower(preset.width - preset.marginX * .58, preset.marginY * .72, minSide * .055, 8, '#e0b331', '#8a6418', 0); }
        if (motif === 'paper') drawPaperLines(preset, minSide, '#a66a36');
        if (motif === 'night') drawNightSky(preset, minSide, '#dbeafe');
        if (motif === 'clean' || motif === 'cream') drawCleanFrame(preset, minSide, motif === 'cream' ? '#b77935' : '#1c8152');
        if (motif === 'emerald') drawEmeraldGlow(preset, minSide, '#d8f36a');
        if (motif === 'photo') drawPhotoBands(preset, minSide, '#ffffff');
        if (motif === 'education') drawEducationDetails(preset, minSide, '#1d5d8f');
    }

    function drawEmptyPlaceholder(box, preset) {
        var value = locale === 'ur' ? 'آپ کا اقتباس یہاں' : 'Your quote appears here';
        var fontSize = Math.max(28, Math.min(76, Math.round(Math.min(preset.width, preset.height) * .058)));
        var x = state.text.align === 'right' ? box.x + box.width : state.text.align === 'left' ? box.x : box.x + box.width / 2;
        var y = box.y + Math.max(fontSize, (box.height - fontSize) / 2 + fontSize);
        ctx.save();
        ctx.direction = 'rtl';
        ctx.textAlign = state.text.align === 'left' ? 'left' : state.text.align === 'right' ? 'right' : 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.globalAlpha = .34;
        ctx.fillStyle = state.text.color || '#172a21';
        ctx.font = fontSize + 'px "' + (state.text.fontFamily || 'Noto Nastaliq Urdu') + '"';
        ctx.fillText(value, x, y);
        ctx.restore();
    }

    function drawTextObject(objectId, box, preset) {
        var object = state[objectId];
        if (!object || (objectId === 'attribution' && (!object.enabled || !String(object.value || '').trim()))) return null;
        var fontSize = objectId === 'attribution' ? Math.max(16, Math.round(Number(state.text.fontSize || 64) * (Number(object.fontSizeRatio) || .44))) : Number(object.fontSize) || 64;
        var textProject = Object.assign({}, state, { text: Object.assign({}, state.text), attribution: Object.assign({}, state.attribution, { enabled: false, value: '' }) });
        if (objectId === 'attribution') textProject.text = Object.assign({}, state.text, { value: object.value, fontFamily: object.fontFamily || 'Noto Naskh Arabic', fontSize: fontSize, fontMode: 'manual', lineHeight: 1.35, align: state.text.align });
        else textProject.text.fontSize = fontSize;
        var availableHeight = box.height || Math.max(100, preset.height - box.y - preset.marginY);
        var layout = objectId === 'text' && object.fontMode === 'auto' ? core.findBestFontSize(ctx, textProject, { x: box.x, y: box.y, width: box.width, height: availableHeight }) : core.layoutCardText(ctx, textProject, { x: box.x, y: box.y, width: box.width, height: availableHeight });
        if (objectId === 'text') object.fontSize = layout.fontSize || object.fontSize;
        currentLayouts[objectId] = layout;
        if (interactionState.editingObjectId === objectId) return layout;
        ctx.save(); ctx.direction = 'rtl'; ctx.textAlign = state.text.align === 'left' ? 'left' : state.text.align === 'right' ? 'right' : 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = object.color || state.text.color || '#172a21'; var shadow = objectId === 'text' ? shadowFor(state.text.shadow) : null; if (shadow) { ctx.shadowColor = shadow.color; ctx.shadowBlur = shadow.blur; ctx.shadowOffsetY = shadow.y; }
        var family = '"' + (object.fontFamily || state.text.fontFamily) + '"'; ctx.font = layout.fontSize + 'px ' + family; var ascent = ((layout.lines[0] && layout.lines[0].fontSize) || layout.fontSize) * .88; var y = state.text.verticalAlign === 'top' || objectId === 'attribution' ? box.y + ascent : state.text.verticalAlign === 'bottom' ? box.y + availableHeight - layout.height + ascent : box.y + (availableHeight - layout.height) / 2 + ascent; var x = state.text.align === 'right' ? box.x + box.width : state.text.align === 'left' ? box.x : box.x + box.width / 2;
        // An emphasised first line carries its own size (WU-UXR-002 Slice L): move down by the next line's ascent.
        // A line with no Urdu letters (English, or a wrapped "Friday!") is drawn left to right so its punctuation stays at the end; alignment is unchanged.
        layout.lines.forEach(function (line, index) { if (line.fontSize) ctx.font = line.fontSize + 'px ' + family; ctx.direction = /[؀-ۿ]/.test(line.text || '') ? 'rtl' : 'ltr'; if (line.text) ctx.fillText(core.isolateBidiRuns(line.text), x, y); var next = layout.lines[index + 1]; y += next && next.lineHeight && line.lineHeight ? (line.lineHeight + next.lineHeight) / 2 : layout.lineHeight; if (line.isParagraphEnd && index < layout.lines.length - 1) y += layout.lineHeight * .22; });
        ctx.restore();
        return layout;
    }
    function drawCard(options) {
        options = options || {};
        var token = ++renderToken;
        var preset = getPreset();
        canvas.width = preset.width; canvas.height = preset.height;
        ctx.clearRect(0, 0, preset.width, preset.height);
        if (state.background.type === 'gradient') { ctx.fillStyle = gradientFor(state.background.gradientId, preset.width, preset.height); ctx.fillRect(0, 0, preset.width, preset.height); } else { ctx.fillStyle = state.background.color || '#ffffff'; ctx.fillRect(0, 0, preset.width, preset.height); }
        if (state.background.type === 'image' && currentAsset) { var placement = core.calculateImagePlacement(currentAsset, preset, state.background.fit, state.background.positionX, state.background.positionY); ctx.save(); if (state.background.blur) ctx.filter = 'blur(' + state.background.blur + 'px)'; ctx.drawImage(currentAsset.image, placement.x, placement.y, placement.width, placement.height); ctx.restore(); } else if (state.background.type === 'image') { ctx.fillStyle = 'rgba(30,50,40,.12)'; ctx.fillRect(0, 0, preset.width, preset.height); }
        if (state.background.type === 'image' && state.background.overlayOpacity) { ctx.fillStyle = state.background.overlayColor + Math.round(state.background.overlayOpacity * 255).toString(16).padStart(2, '0'); ctx.fillRect(0, 0, preset.width, preset.height); }
        var template = core.TEMPLATES.find(function (item) { return item.id === state.templateId; }) || core.TEMPLATES[0];
        var libraryTemplate = templateLibrary && state.libraryTemplateId && Array.isArray(templateLibrary.TEMPLATES) ? templateLibrary.TEMPLATES.find(function (item) { return item.id === state.libraryTemplateId; }) : null;
        var libraryStyle = libraryTemplate && libraryTemplate.style ? libraryTemplate.style : null;
        var minSide = Math.min(preset.width, preset.height);
        var motif = libraryStyle && libraryStyle.id ? libraryStyle.id : template.decoration && template.decoration.motif;
        // A designer background is finished artwork: no template motif, frame or accent on top of it (CARD-UX-007).
        var designer = state.background.type === 'image' && safeAreaInsets(state.background.safeArea);
        if (motif && !designer) drawMotif(motif, preset, minSide);
        if (!designer && template.decoration && template.decoration.border && template.decoration.border.enabled) { ctx.strokeStyle = template.decoration.border.color; ctx.lineWidth = Math.max(2, minSide * .004); ctx.strokeRect(preset.marginX * .55, preset.marginY * .55, preset.width - preset.marginX * 1.1, preset.height - preset.marginY * 1.1); }
        if (!designer) { ctx.strokeStyle = template.decoration.accent; ctx.lineWidth = Math.max(3, minSide * .006); if (state.text.align === 'center') ctx.beginPath(), ctx.moveTo(preset.width / 2 - minSide * .09, preset.marginY * .82), ctx.lineTo(preset.width / 2 + minSide * .09, preset.marginY * .82), ctx.stroke(); else { ctx.fillStyle = template.decoration.accent; var accentWidth = minSide * .12; ctx.fillRect(state.text.align === 'right' ? preset.width - preset.marginX - accentWidth : preset.marginX, preset.marginY * .82, accentWidth, Math.max(3, minSide * .006)); } }
        currentLayouts = {};
        var textBox = objectRect('text');
        if (String(state.text.value || '').trim()) drawTextObject('text', textBox, preset);
        else if (!options.export && interactionState.editingObjectId !== 'text') drawEmptyPlaceholder(textBox, preset);
        drawTextObject('attribution', objectRect('attribution'), preset);
        if (state.watermark.enabled) { ctx.save(); ctx.direction = 'ltr'; ctx.font = Math.max(16, Math.round(minSide * .018)) + 'px "Segoe UI", Arial, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.72)'; if (state.background.type === 'solid' && !/^#(0|1|2|3)/i.test(state.background.color || '')) ctx.fillStyle = 'rgba(20,50,35,.55)'; ctx.textAlign = state.watermark.position === 'bottom-right' ? 'right' : state.watermark.position === 'bottom-center' ? 'center' : 'left'; var watermarkX = state.watermark.position === 'bottom-right' ? preset.width - preset.marginX : state.watermark.position === 'bottom-center' ? preset.width / 2 : preset.marginX; ctx.fillText('Write-Urdu.com', watermarkX, preset.height - Math.max(30, preset.marginY * .42)); ctx.restore(); }
        if (token === renderToken) { root.querySelector('[data-card-dimensions]').textContent = preset.width + ' × ' + preset.height + ' px'; syncFitWarning(); root.querySelector('[data-accessible-card-text]').textContent = state.text.value; if (currentLayouts.text && currentLayouts.text.overflow && state.text.fontMode === 'manual') setStatus(t('fitWarning'), 'error'); syncSocialControls(); document.dispatchEvent(new CustomEvent('write-urdu:card-rendered', { detail: { preset: preset.id, socialMode: socialConfig && socialConfig.id } })); }
    }
    function requestRender() { if (renderQueued) return; renderQueued = true; window.requestAnimationFrame(function () { renderQueued = false; ensureProjectFonts().then(drawCard); }); }

    function exportMime() { return socialConfig && socialExportFormat === 'jpeg' ? 'image/jpeg' : 'image/png'; }
    // Unnamed cards download as urdu-<use case>-<date>.png: no "Untitled" and no spaces (CARD-UX-030).
    function filename() { var named = state.name && state.name !== 'Untitled card' ? state.name : ''; var date = new Date().toISOString().slice(0, 10); if (socialConfig && social.safeFilename) return social.safeFilename(named || socialConfig.filenamePrefix, socialExportFormat); return named ? core.safeFilename(named, 'write-urdu-card').replace(/\s+/g, '-') + '-' + date + '.png' : 'urdu-' + (state.useCase || 'card') + '-' + date + '.png'; }
    function exportBlob() { var mime = exportMime(); return new Promise(function (resolve, reject) { canvas.toBlob(function (blob) { blob ? resolve(blob) : reject(new Error('Image generation failed')); }, mime, mime === 'image/jpeg' ? socialJpegQuality : undefined); }); }
    function downloadBlob(blob, name) { var url = URL.createObjectURL(blob); var link = document.createElement('a'); link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove(); window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000); }
    function exportPng() { if (window.WriteUrduCardStudioInteractionApi && window.WriteUrduCardStudioInteractionApi.commit) window.WriteUrduCardStudioInteractionApi.commit(); if (!state.text.value.trim() || state.text.value === core.DEFAULT_TEXT) { refuse(t('emptyText')); focusCardText(); return Promise.reject(new Error('empty')); } setStatus(t('preparing')); return ensureProjectFonts().then(function () { return drawCard({ export: true }); }).then(exportBlob).then(function (blob) { var format = exportMime() === 'image/jpeg' ? 'jpeg' : 'png'; downloadBlob(blob, filename()); document.dispatchEvent(new CustomEvent('write-urdu:card-export-completed', { detail: { format: format } })); setStatus((socialConfig ? ((socialExportFormat === 'jpeg' ? 'JPEG' : 'PNG') + ' downloaded.') : t('downloaded')) + ' Want a link to share too? Try Publish & Share above.'); return blob; }); }
    function shareCard() { return exportPng().then(function (blob) { var name = filename(); var file = new File([blob], name, { type: exportMime() }); if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: socialConfig ? socialConfig.title : 'Urdu card' }).then(function () { setStatus(t('shared')); }); setStatus(t('shareFallback')); }).catch(function (error) { if (error && error.name === 'AbortError') return; if (error && error.message !== 'empty') setStatus(error.message || 'Unable to export image.', 'error'); }); }

    function focusCardText() { var field = document.getElementById('cardText'); if (!field || !field.offsetParent) return; try { field.focus({ preventScroll: true }); } catch (error) { field.focus(); } field.scrollIntoView({ block: 'center' }); }
    // During a Roman Urdu outage the input-mode alert is the only status; hide the older line under the field (CARD-UX-022).
    function syncTransliterationNotice() {
        var notice = root.querySelector('.card-studio-transliteration'); if (!notice) return;
        var alert = root.querySelector('[data-input-mode-alert]');
        var outage = !!(alert && !alert.hidden && alert.dataset.inputModeAlertState === 'unavailable');
        if (notice.hidden !== outage) notice.hidden = outage; // only write on change: the observer watches `hidden`
    }
    function watchInputModeAlert() {
        syncTransliterationNotice();
        if (typeof MutationObserver === 'function') new MutationObserver(syncTransliterationNotice).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'data-input-mode-alert-state'] });
    }

    function bindControls() {
        // The next input or click releases a sticky error; remember the pressed button so a refusal can appear next to it.
        document.addEventListener('pointerdown', function (event) { releaseStickyStatus(); lastPressedButton = event.target && event.target.closest ? event.target.closest('button') : null; }, true);
        document.addEventListener('keydown', function (event) { releaseStickyStatus(); if (event.target && event.target.tagName === 'BUTTON') lastPressedButton = event.target; }, true);
        // Typing fixes the problem an error described, so clear the error as well.
        root.addEventListener('input', function () { var status = root.querySelector('[data-card-status]'); var hadError = status && status.dataset.sticky === 'true'; releaseStickyStatus(); if (hadError) setStatus(''); }, true);
        var emptyCueDismiss = root.querySelector('[data-card-empty-cue-dismiss]');
        if (emptyCueDismiss) emptyCueDismiss.addEventListener('click', function () {
            emptyCueDismissed = true;
            try { localStorage.setItem(emptyCueKey, '1'); } catch (error) {}
            syncEmptyStateGuidance();
        });
        root.querySelectorAll('[data-card-field]').forEach(function (element) {
            var typing = element.tagName === 'TEXTAREA' || element.type === 'text';
            function apply(event) {
                noteFieldEdit(element);
                // Designer backgrounds set the colour inside a history batch; any other colour change is the person's choice.
                if (!historyBatchDepth && element.dataset.cardField === 'text.color') textColorChosen = true;
                userChanged = true; setNested(state, element.dataset.cardField, inputValue(element)); state = core.normalizeCardProject(state); requestRender(); syncControls(); scheduleSave();
            }
            element.addEventListener('input', apply);
            // A select, checkbox or released slider is one finished change; typing waits for a pause or blur.
            element.addEventListener('change', function (event) { apply(event); if (!typing) flushHistory(); });
            if (typing) element.addEventListener('blur', flushHistory);
        });
        // Typing an author switches the credit line on, unless the writer has switched it off themselves (CARD-UX-006).
        var attributionField = document.getElementById('cardAttribution');
        var attributionBox = root.querySelector('[data-card-field="attribution.enabled"]');
        if (attributionBox) attributionBox.addEventListener('change', function () { attributionUnticked = !attributionBox.checked; state.attribution.unticked = attributionUnticked; });
        if (attributionField) attributionField.addEventListener('input', function () {
            if (state.attribution.enabled || attributionUnticked || state.attribution.unticked || !String(state.attribution.value || '').trim()) return;
            state.attribution.enabled = true; state = core.normalizeCardProject(state); syncControls(); requestRender(); scheduleSave();
        });
        var emphasisToggle = root.querySelector('[data-card-emphasis]'); if (emphasisToggle) emphasisToggle.addEventListener('change', function (event) { flushHistory(); var before = snapshotState(); userChanged = true; state.text.emphasis = event.target.checked ? 'first-line' : 'none'; commitHistory(before); requestRender(); scheduleSave(); });
        root.querySelector('[data-card-font-auto]').addEventListener('change', function (event) { userChanged = true; state.text.fontMode = event.target.checked ? 'auto' : 'manual'; document.getElementById('cardFontSize').disabled = event.target.checked; requestRender(); scheduleSave(); });
        root.querySelectorAll('[data-card-action="download"]').forEach(function (button) { button.addEventListener('click', function () { exportPng().catch(function () {}); }); }); root.querySelectorAll('[data-card-action="share"]').forEach(function (button) { button.addEventListener('click', shareCard); });
        // Reset no longer asks first: it can be undone, photo included (CARD-UX-018).
        root.querySelector('[data-card-action="reset"]').addEventListener('click', function () {
            if (window.WriteUrduCardStudioInteractionApi && window.WriteUrduCardStudioInteractionApi.commit) window.WriteUrduCardStudioInteractionApi.commit();
            flushHistory();
            var before = snapshotState();
            userChanged = true; state = freshProject(); clearAsset(); syncControls(); requestRender(); scheduleSave();
            commitHistory(before);
            statusAction(t('resetDone'), t('undo'), 'data-card-reset-undo', function () { var api = window.WriteUrduCardStudioInteractionApi; if (api && api.undo) api.undo(); });
        });
        document.getElementById('cardPreset').addEventListener('change', function (event) { if (window.WriteUrduCardStudioInteractionApi && window.WriteUrduCardStudioInteractionApi.commit) window.WriteUrduCardStudioInteractionApi.commit(); userChanged = true; state = core.applyPreset(state, event.target.value); syncControls(); requestRender(); scheduleSave(); });
        document.getElementById('cardImage').addEventListener('change', function (event) {
            // A designer background arrives inside the library's history batch; a person's own upload is its own undo step.
            var batched = event.target.dataset.wuHistoryBatch === '1'; delete event.target.dataset.wuHistoryBatch;
            var file = event.target.files && event.target.files[0]; if (!file) { if (batched) endHistoryBatch(); return; }
            if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 15 * 1024 * 1024) { if (batched) endHistoryBatch(); refuse(t('imageError')); event.target.value = ''; return; }
            if (!batched) flushHistory();
            var before = batched ? null : snapshotState();
            // A designer background is remembered by registry id so its public link can reopen it (WU-UXR-002 Slice J); an upload clears it.
            state.background.libraryId = event.target.dataset.wuBackgroundLibraryId || null; delete event.target.dataset.wuBackgroundLibraryId;
            // Any background image settles a maker's pending designer default (WU-UXR-002 Slice M).
            delete state.background.pendingLibraryId;
            userChanged = true; var designerSafeArea = event.target.dataset.wuBackgroundSafeArea; delete event.target.dataset.wuBackgroundSafeArea; try { state.background.safeArea = designerSafeArea ? JSON.parse(designerSafeArea) : null; } catch (error) { state.background.safeArea = null; }
            var url = URL.createObjectURL(file); var image = new Image();
            image.onload = function () {
                if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl); currentObjectUrl = url; currentAsset = { image: image, width: image.naturalWidth, height: image.naturalHeight };
                state.background.type = 'image'; state.background.imageAssetId = newAssetId(); currentAssetId = state.background.imageAssetId;
                if (!designerSafeArea) makePhotoTextReadable(image);
                state = core.normalizeCardProject(state); syncControls(); requestRender(); scheduleSave();
                var assetId = state.background.imageAssetId, projectId = state.id;
                dbPut('assets', { id: assetId, projectId: projectId, blob: file, updatedAt: new Date().toISOString() }).then(function () { return pruneCardAssets(projectId, assetId); }).catch(function () {});
                if (batched) endHistoryBatch(); else commitHistory(before);
            };
            image.onerror = function () { URL.revokeObjectURL(url); event.target.value = ''; if (batched) endHistoryBatch(); refuse(t('imageError')); };
            image.src = url;
        });
        root.querySelector('[data-card-action="remove-image"]').addEventListener('click', function () { userChanged = true; var template = core.TEMPLATES.find(function (item) { return item.id === state.templateId; }) || core.TEMPLATES[0]; state.background.type = template.background.type; state.background.color = template.background.color || state.background.color; state.background.gradientId = template.background.gradientId || null; state.background.imageAssetId = null; currentAsset = null; if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl); currentObjectUrl = null; syncControls(); requestRender(); scheduleSave(); setStatus(t('imageRemoved')); });
        root.querySelector('[data-card-transliteration-retry]').addEventListener('click', initialiseTransliteration);
        if (socialConfig) {
            var socialToggle = root.querySelector('[data-social-safe-toggle]');
            var socialFormat = root.querySelector('[data-social-export-format]');
            var socialQuality = root.querySelector('[data-social-jpeg-quality]');
            var socialCaption = root.querySelector('[data-social-caption]');
            if (socialToggle) socialToggle.addEventListener('change', syncSocialControls);
            if (socialFormat) socialFormat.addEventListener('change', function (event) { socialExportFormat = event.target.value === 'jpeg' ? 'jpeg' : 'png'; syncSocialControls(); });
            if (socialQuality) socialQuality.addEventListener('input', function (event) { socialJpegQuality = Math.max(.6, Math.min(1, Number(event.target.value) || .9)); syncSocialControls(); });
            if (socialCaption) socialCaption.addEventListener('click', copySocialCaption);
        }
    }

    function restoreAsset() {
        var id = state.background.imageAssetId;
        return dbGetAsset(id).then(function (asset) {
            if (!asset || !asset.blob || state.background.imageAssetId !== id) return;
            var url = URL.createObjectURL(asset.blob); var image = new Image();
            image.onload = function () {
                if (state.background.imageAssetId !== id) { URL.revokeObjectURL(url); return; }
                if (currentObjectUrl && currentObjectUrl !== url) URL.revokeObjectURL(currentObjectUrl);
                currentObjectUrl = url; currentAssetId = id; currentAsset = { image: image, width: image.naturalWidth, height: image.naturalHeight }; requestRender();
            };
            image.src = url;
        }).catch(function () {});
    }
    function setInteractionState(next) { interactionState = Object.assign({}, interactionState, next || {}); requestRender(); }
    function updateObjectRect(objectId, rect, options) { userChanged = true; setObjectRect(objectId, rect, options); state = core.normalizeCardProject(state); requestRender(); syncControls(); if (!options || options.save !== false) scheduleSave(); }
    function updateObjectText(objectId, value, options) { userChanged = true; if (objectId === 'attribution') state.attribution.value = String(value == null ? '' : value); else state.text.value = String(value == null ? '' : value); state = core.normalizeCardProject(state); requestRender(); syncControls(); if (!options || options.save !== false) scheduleSave(); }
    function updateTextStyle(patch, options) { userChanged = true; state.text = Object.assign({}, state.text, patch || {}); state = core.normalizeCardProject(state); requestRender(); syncControls(); if (!options || options.save !== false) scheduleSave(); }
    function replaceState(next, options) { userChanged = true; state = core.normalizeCardProject(next); syncAssetToState(); requestRender(); syncControls(); if (!options || options.save !== false) scheduleSave(); }
    // The background library restyles the credit line to match a designer background; the writer's own bigger size stays.
    function updateAttribution(patch, options) {
        userChanged = true; patch = patch || {};
        var next = Object.assign({}, state.attribution);
        if (patch.color) next.color = patch.color;
        if (patch.fontFamily) next.fontFamily = patch.fontFamily;
        if (patch.minFontSizeRatio) next.fontSizeRatio = Math.max(Number(next.fontSizeRatio) || 0, patch.minFontSizeRatio);
        state.attribution = next; state = core.normalizeCardProject(state); requestRender(); syncControls();
        if (!options || options.save !== false) scheduleSave();
    }
    function setObjectAlignment(value) { state.text.align = ['left', 'center', 'right'].includes(value) ? value : state.text.align; state = core.normalizeCardProject(state); requestRender(); syncControls(); scheduleSave(); }
    function resetObject(objectId) { var preset = getPreset(); state[objectId].transform = core.defaultTransform(preset, objectId); state[objectId].transform.positionCustomized = false; state[objectId].transform.widthCustomized = false; state = core.normalizeCardProject(state); requestRender(); syncControls(); scheduleSave(); }
    function exposeApplication() {
        window.WriteUrduCardStudioApp = {
            getState: function () { return state; },
            getPreset: getPreset,
            getObjectRect: objectRect,
            getObjectValue: activeObjectValue,
            getLayouts: function () { return currentLayouts; },
            getCanvas: function () { return canvas; },
            getArtboard: function () { return root.querySelector('[data-card-artboard]'); },
            updateObjectRect: updateObjectRect,
            updateObjectText: updateObjectText,
            updateTextStyle: updateTextStyle,
            replaceState: replaceState,
            updateAttribution: updateAttribution,
            setObjectAlignment: setObjectAlignment,
            resetObject: resetObject,
            setInteractionState: setInteractionState,
            getInteractionState: function () { return interactionState; },
            requestRender: requestRender,
            syncControls: syncControls,
            scheduleSave: scheduleSave,
            hasUserWork: function () { return hasUserWork(state); },
            forkProject: forkProject,
            openProject: openProject,
            repeatForkNotice: repeatForkNotice,
            ensureFont: ensureFont,
            ensureProjectFonts: ensureProjectFonts,
            notify: notify,
            flushHistory: flushHistory,
            beginHistoryBatch: beginHistoryBatch,
            endHistoryBatch: endHistoryBatch
        };
    }
    function initialise() {
        fillOptions();
        var incoming = readIncoming();
        bindBack();
        var selectedTemplate = readTemplateSelection();
        var handoffPending = !socialConfig && !nameArtMode && pendingHandoff();
        startedFresh = Boolean(incoming || selectedTemplate || handoffPending);
        var saved = startedFresh ? null : readLocalProject();
        if (selectedTemplate && templateLibrary && typeof templateLibrary.applyToCardProject === 'function') {
            state = templateLibrary.applyToCardProject(
                core,
                socialConfig && social.applyDefaults ? social.applyDefaults(core, core.createDefaultCardProject(incoming || ''), socialConfig.id, incoming) : core.createDefaultCardProject(incoming || ''),
                selectedTemplate,
                { useSampleText: incoming == null }
            );
        } else {
            state = core.normalizeCardProject(incoming != null ? (socialConfig && social.applyDefaults ? social.applyDefaults(core, core.createDefaultCardProject(incoming), socialConfig.id, incoming) : core.createDefaultCardProject(incoming)) : saved || (socialConfig && social.applyDefaults ? social.applyDefaults(core, core.createDefaultCardProject(''), socialConfig.id) : state));
        }
        bindControls(); syncControls(); restoreAsset(); exposeApplication(); requestRender(); initialiseTransliteration(); watchInputModeAlert();
        document.dispatchEvent(new CustomEvent('write-urdu:card-studio-ready'));
        if (!saved && !nameArtMode) {
            if (!startedFresh) setStatus(t('privacy'));
            dbGetLatest().then(function (latest) {
                // The previous card stays saved under its own id; say where it went.
                if (latest && startedFresh && latest.id !== state.id && hasUserWork(latest)) announceFork();
                if (!latest || userChanged || startedFresh) { renderRecent(); return; }
                state = fromRecord(latest); syncControls(); restoreAsset(); requestRender(); renderRecent();
            }).catch(function () {});
        }
        document.addEventListener('write-urdu:locale-change', function () { applyLocale(); renderRecent(); });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialise); else initialise();
}());
