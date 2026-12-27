(function () {
    'use strict';

    var LOCALE_KEY = 'write-urdu:locale:v1';
    var currentLocale = readLocale();
    var LOCALE_TRANSFER_KEY = 'write-urdu:locale-transfer:v1';
    var deferredInstallPrompt = null;

    var links = [
        { href: '/', match: ['/', '/index.html'], key: 'home', label: 'Write Urdu', icon: 'home' },
        { href: '/urdu-editor', match: ['/urdu-editor', '/urdu-editor.html'], key: 'editor', label: 'Rich Text Editor', icon: 'edit' },
        { href: '/urdu-keyboard', match: ['/urdu-keyboard', '/urdu-keyboard.html'], key: 'keyboard', label: 'Urdu Keyboard', icon: 'keyboard' },
        { href: '/urdu-alphabet', match: ['/urdu-alphabet', '/urdu-alphabet.html'], key: 'alphabet', label: 'Urdu Alphabet', icon: 'alphabet', secondary: true },
        { href: '/urdu-card-studio', match: ['/urdu-card-studio', '/urdu-card-studio.html'], key: 'cardStudio', label: 'Card Studio', icon: 'card' },
        { href: '/urdu-invoice-generator', match: ['/urdu-invoice-generator', '/urdu-invoice-generator.html'], key: 'invoiceGenerator', label: 'Invoice Generator', icon: 'invoice' },
        { href: '/stylish-urdu-text-generator', match: ['/stylish-urdu-text-generator', '/stylish-urdu-text-generator.html'], key: 'stylishText', label: 'Stylish Urdu Text', icon: 'sparkle', group: 'create' },
        { href: '/urdu-name-art-maker', match: ['/urdu-name-art-maker', '/urdu-name-art-maker.html'], key: 'nameArt', label: 'Urdu Name Art', icon: 'name', group: 'create' },
        { href: '/urdu-whatsapp-status-maker', match: ['/urdu-whatsapp-status-maker', '/urdu-whatsapp-status-maker.html'], key: 'whatsappMaker', label: 'WhatsApp Status Maker', icon: 'phone', group: 'create' },
        { href: '/urdu-instagram-post-maker', match: ['/urdu-instagram-post-maker', '/urdu-instagram-post-maker.html'], key: 'instagramMaker', label: 'Instagram Post Maker', icon: 'image', group: 'create' },
        { href: '/urdu-templates', match: ['/urdu-templates', '/urdu-templates.html'], key: 'templates', label: 'Templates', icon: 'grid' },
        { href: '/qr-code-generator', match: ['/qr-code-generator', '/qr-code-generator.html'], key: 'qrGenerator', label: 'QR Code Generator', icon: 'qr' },
        { href: '/urdu-text-cleaner', match: ['/urdu-text-cleaner', '/urdu-text-cleaner.html'], key: 'textCleaner', label: 'Urdu Text Cleaner', icon: 'sliders', secondary: true },
        { href: '/urdu-ocr', match: ['/urdu-ocr', '/urdu-ocr.html'], key: 'urduOcr', label: 'Image to Urdu Text', icon: 'image', secondary: true },
        { href: '/write-urdu-documentation', match: ['/write-urdu-documentation', '/write-urdu-documentation.html'], key: 'documentation', label: 'Documentation', icon: 'book', secondary: true },
        { href: '/how-to-write-urdu-on-photo', match: ['/how-to-write-urdu-on-photo'], key: 'photoGuide', label: 'Urdu on Photo Guide', icon: 'image', secondary: true },
        { href: '/how-to-share-urdu-writing-online', match: ['/how-to-share-urdu-writing-online'], key: 'shareGuide', label: 'Share Urdu Guide', icon: 'share', secondary: true },
        { href: '/write-urdu-features', match: ['/write-urdu-features', '/write-urdu-features.html'], key: 'features', label: 'Features', icon: 'sliders', secondary: true },
        { href: '/english-urdu-typing-tutorial', match: ['/english-urdu-typing-tutorial', '/english-urdu-typing-tutorial.html'], key: 'tutorials', label: 'Tutorials', icon: 'play', secondary: true },
        { href: '/urdu-faq', match: ['/urdu-faq', '/urdu-faq.html'], key: 'faq', label: 'FAQ', icon: 'question', secondary: true },
        { href: '/write-urdu-privacy', match: ['/write-urdu-privacy', '/write-urdu-privacy.html'], key: 'privacy', label: 'Privacy and terms', icon: 'shield', secondary: true }
    ];

    var navIcons = {
        home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5M9.5 21v-6h5v6"/>',
        edit: '<path d="m4 16.5-.8 4.3 4.3-.8L19.4 8.1l-3.5-3.5L4 16.5Z"/><path d="m14.5 6.5 3.5 3.5"/>',
        keyboard: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M7 14h10"/>',
        alphabet: '<circle cx="12" cy="12" r="9"/><path d="M8 16V8h2.8a2 2 0 0 1 0 4H8m2.8 0H12"/>',
        card: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 15h10M7 11h6M7 8h3"/>',
        sparkle: '<path d="m12 2 1.5 6.5L20 10l-6.5 1.5L12 18l-1.5-6.5L4 10l6.5-1.5L12 2Z"/><path d="m19 16 .6 2.4L22 19l-2.4.6L19 22l-.6-2.4L16 19l2.4-.6L19 16Z"/>',
        name: '<path d="M4 19c2.3-4.8 4.8-7.2 7.5-7.2 2.6 0 3.2 2.2 5 2.2 1.1 0 2.3-.7 3.5-2"/><path d="M6 7.5c1.3-1.7 2.8-2.5 4.4-2.5 1.2 0 2.2.4 3.2 1.2"/>',
        phone: '<path d="M7 3.5 4.8 5c-.9.6-.9 2-.4 3.2 2.2 5.1 5.7 8.6 10.8 10.8 1.2.5 2.6.5 3.2-.4l1.5-2.2-4.1-2.5-1.7 1.7c-2.2-1.1-4.1-3-5.2-5.2l1.7-1.7L7 3.5Z"/>',
        image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.4"/><path d="m4 17 5-5 3.5 3 2.5-2.5 6 5"/>',
        grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
        qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM17 14h3"/>',
        invoice: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
        book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M4 5.5V21M8 7h8M8 10h8"/>',
        sliders: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="18" r="2"/>',
        play: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/>',
        question: '<circle cx="12" cy="12" r="9"/><path d="M9.8 9a2.3 2.3 0 1 1 3.8 1.7c-1.1.8-1.6 1.2-1.6 2.5M12 16.5h.01"/>',
        shield: '<path d="M12 3 19 6v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/>',
        share: '<path d="M8 12h8"/><path d="m13 7 5 5-5 5"/><path d="M6 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2"/>'
    };
    function navIcon(name) { return '<span class="wu-nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">' + (navIcons[name] || navIcons.grid) + '</svg></span>'; }

    var dictionary = {
        en: {
            brand: 'Write Urdu',
            skipToContent: 'Skip to main content',
            tagline: 'Write Urdu, simply · English to Urdu typing',
            nav: {
                home: 'Write Urdu', editor: 'Rich Text Editor', keyboard: 'Urdu Keyboard',
                alphabet: 'Urdu Alphabet', cardStudio: 'Card Studio', invoiceGenerator: 'Invoice Generator', stylishText: 'Stylish Urdu Text', nameArt: 'Urdu Name Art', whatsappMaker: 'WhatsApp Status Maker', instagramMaker: 'Instagram Post Maker', templates: 'Templates', qrGenerator: 'QR Code Generator', textCleaner: 'Fix Urdu Text', urduOcr: 'Image to Urdu Text', documentation: 'Help & Guides', photoGuide: 'Write Urdu on a Photo', shareGuide: 'Share Urdu Writing', features: 'Features',
                tutorials: 'Tutorials', faq: 'FAQ', privacy: 'Privacy and terms', create: 'Create', more: 'More', feedback: 'Feedback'
            },
            footer: {
                home: 'Write Urdu', faq: 'FAQ', documentation: 'Documentation', features: 'Features',
                formatting: 'Editor formatting guide', tutorials: 'Tutorials', privacy: 'Privacy and terms',
                sitemap: 'Sitemap', search: 'Search', why: 'Why Write Urdu?', cardStudio: 'Card Studio', invoiceGenerator: 'Invoice Generator', stylishText: 'Stylish Urdu Text', nameArt: 'Urdu Name Art', templates: 'Templates', qrGenerator: 'QR Code Generator', textCleaner: 'Fix Urdu Text', urduOcr: 'Image to Urdu Text', quran: 'Learn Quran Online',
                eyebrow: 'WRITE URDU TOOLS', description: 'A simple, private space to type, format, and share Urdu online.',
                local: 'Runs in your browser', noAccount: 'No account required', tools: 'Tools', learn: 'Learn and explore',
                about: 'About Write Urdu', privacyNote: 'Your writing stays on this device unless you choose to export or share it.', made: 'Made for Urdu writers everywhere', transliteration: 'Roman Urdu to Urdu converter', fonts: 'Compare Urdu fonts',
                note: '© Write Urdu. Free Urdu writing and creative tools.'
            },
            header: { local: 'Runs in your browser', noAccount: 'No account required', free: 'Free to use', privacy: 'Private by default · export or share when ready.' },
            aria: { primary: 'Primary navigation', footer: 'Footer navigation', switchUrdu: 'Switch to Urdu', switchEnglish: 'Switch to English' },
            home: {
                startTyping: 'Start typing', exploreTools: 'Explore more tools', learnHow: 'Learn how it works',
                howEyebrow: 'A simple path to Urdu script', howTitle: 'How it works',
                stepOneTitle: 'Type with English letters.', stepOneCopy: 'Write the Urdu words you want using familiar English letters.',
                stepTwoTitle: 'Press Space.', stepTwoCopy: 'Each completed word turns into Urdu script and suggestions remain available.',
                stepThreeTitle: 'Use your Urdu anywhere.', stepThreeCopy: 'Copy, export, format, design a card, or continue into another tool.'
            },
            languageAction: 'اردو',
            ui: {
                'Copy text': 'Copy text', Export: 'Export', Share: 'Share', More: 'More', Clear: 'Clear',
                'Basic editor': 'Basic editor', 'Rich editor': 'Rich editor', Save: 'Save',
                'Save as text file': 'Save as text file', 'Text file': 'Text file', 'Word document': 'Word document',
                'PDF document': 'PDF document', 'PNG image': 'PNG image', Print: 'Print', 'Typing help': 'Typing help',
                'Font samples': 'Font samples', Search: 'Search', Feedback: 'Feedback', Documentation: 'Documentation',
                Features: 'Features', Tutorials: 'Tutorials', FAQ: 'FAQ', 'Editor formatting guide': 'Editor formatting guide',
                'Privacy and terms': 'Privacy and terms', Sitemap: 'Sitemap', 'Why Write Urdu?': 'Why Write Urdu?',
                'Learn Quran Online': 'Learn Quran Online', 'Loading transliteration...': 'Loading transliteration...',
                Filename: 'Filename', Restore: 'Restore', 'Recent drafts': 'Recent drafts', 'Clear history': 'Clear history',
                'No saved drafts yet.': 'No saved drafts yet.', 'Find & replace': 'Find & replace', 'Focus mode': 'Focus mode',
                'Insert Urdu comma': 'Insert Urdu comma', 'Enter the text you want to find.': 'Enter the text you want to find.',
                'Replace all': 'Replace all', Discard: 'Discard', 'Import text': 'Import text', 'Clean spacing': 'Clean spacing',
                'Drafts are saved only on this device': 'Drafts are saved only on this device', 'No saved drafts yet. Type something to create one.': 'No saved drafts yet. Type something to create one.',
                'Saved on this device': 'Saved on this device', 'Saved on this device at': 'Saved on this device at', 'No local draft': 'No local draft',
                'Local saving unavailable': 'Local saving unavailable', 'Draft could not be saved': 'Draft could not be saved', 'Saving locally…': 'Saving locally…', 'Draft available to restore': 'Draft available to restore',
                'Your local draft has been restored.': 'Your local draft has been restored.', 'Local draft deleted.': 'Local draft deleted.', 'Draft deleted from this device.': 'Draft deleted from this device.',
                'Recent draft restored successfully.': 'Recent draft restored successfully.', 'Draft history cleared from this device.': 'Draft history cleared from this device.', 'No English numerals found.': 'No English numerals found.',
                'Spacing and Urdu punctuation cleaned.': 'Spacing and Urdu punctuation cleaned.', 'Spacing was already clean.': 'Spacing was already clean.', 'Enter text to find.': 'Enter text to find.',
                'Draft saved locally on this device.': 'Draft saved locally on this device.', 'Draft name updated.': 'Draft name updated.', 'Text file imported successfully.': 'Text file imported successfully.', 'Text file could not be imported.': 'Text file could not be imported.',
                'English numerals converted to Urdu numerals.': 'English numerals converted to Urdu numerals.', 'No matching text was found.': 'No matching text was found.',
                'Type some Urdu text before sharing.': 'Type some Urdu text before sharing.', 'Text shared successfully.': 'Text shared successfully.', 'Urdu text copied to the clipboard.': 'Urdu text copied to the clipboard.', 'Type some Urdu text before copying.': 'Type some Urdu text before copying.', 'Copy failed. Press and hold the text, then tap Copy.': 'Copy failed. Press and hold the text, then tap Copy.', 'Copy failed. Select the text and press Ctrl+C.': 'Copy failed. Select the text and press Ctrl+C.', 'Tools': 'Tools', 'Writing tools': 'Writing tools', 'Writing tools, drafts and editor options': 'Writing tools, drafts and editor options', 'word': 'word', 'words': 'words', 'character': 'character', 'characters': 'characters', 'Sign in to save across devices': 'Sign in to save across devices', 'Sign in again to save across devices': 'Sign in again to save across devices', 'Not saved to your account': 'Not saved to your account', 'Saved to your account': 'Saved to your account', 'Saving to your account…': 'Saving to your account…', 'Add some writing before saving to your account': 'Add some writing before saving to your account', 'Type something before saving to your account': 'Type something before saving to your account', 'This document changed on another device': 'This document changed on another device', 'Account save paused — your local draft is safe': 'Account save paused — your local draft is safe', 'Changes saved on this device — account save pending': 'Changes saved on this device — account save pending', 'Saved document was not opened. Your current writing is unchanged.': 'Saved document was not opened. Your current writing is unchanged.', 'Opened from My Documents · Saved to your account': 'Opened from My Documents · Saved to your account', 'Save to my account': 'Save to my account', 'Save now': 'Save now', 'Saving…': 'Saving…', 'Sign in': 'Sign in', 'Open account menu': 'Open account menu', 'Sign out': 'Sign out', 'Create QR Code': 'Create QR Code', 'Publish to Urdu Writers': 'Publish to Urdu Writers', 'Basic Writer controls': 'Basic Writer controls', 'Publish to the community': 'Publish to the community', 'Write Urdu home': 'Write Urdu home', 'Input mode': 'Input mode', 'The selected Urdu font could not be loaded in the editor. Your text has not been changed.': 'The selected Urdu font could not be loaded in the editor. Your text has not been changed.', 'Sharing was unavailable. You can copy the text instead.': 'Sharing was unavailable. You can copy the text instead.', 'Sharing was blocked. Copy the text and share it manually.': 'Sharing was blocked. Copy the text and share it manually.',
                 Cancel: 'Cancel', Close: 'Close', 'Got it': 'Got it', 'Exit focus': 'Exit focus', 'Install app': 'Install app', Rename: 'Rename', Delete: 'Delete', Preview: 'Preview', Shortcuts: 'Shortcuts', 'Keyboard shortcuts': 'Keyboard shortcuts',
                 'Convert English numerals to Urdu numerals': 'Convert English numerals to Urdu numerals',
                'Insert Urdu full stop': 'Insert Urdu full stop', 'Insert Urdu question mark': 'Insert Urdu question mark',
                'Insert Urdu semicolon': 'Insert Urdu semicolon'
            }
        },
        ur: {
            brand: 'رائٹ اردو',
            skipToContent: 'مرکزی مواد پر جائیں',
            tagline: 'آسانی سے اردو لکھیں',
            nav: {
                home: 'رائٹ اردو', editor: 'رچ ٹیکسٹ ایڈیٹر', keyboard: 'اردو کی بورڈ',
                alphabet: 'اردو حروف تہجی', cardStudio: 'کارڈ اسٹوڈیو', invoiceGenerator: 'انوائس جنریٹر', stylishText: 'خوب صورت اردو متن', nameArt: 'اردو نام آرٹ', templates: 'ٹیمپلیٹس', qrGenerator: 'QR کوڈ بنائیں', textCleaner: 'اردو متن درست کریں', urduOcr: 'تصویر سے اردو متن', documentation: 'مدد اور رہنما', photoGuide: 'تصویر پر اردو لکھیں', shareGuide: 'اردو تحریر شیئر کریں', features: 'خصوصیات',
                tutorials: 'سبق', faq: 'سوالات', privacy: 'رازداری اور شرائط', create: 'تخلیق', more: 'مزید', feedback: 'رائے'
            },
            footer: {
                home: 'رائٹ اردو', faq: 'سوالات', documentation: 'دستاویزات', features: 'خصوصیات',
                formatting: 'ایڈیٹر فارمیٹنگ گائیڈ', tutorials: 'سبق', privacy: 'رازداری اور شرائط',
                sitemap: 'سائٹ میپ', search: 'تلاش', why: 'رائٹ اردو کیوں؟', cardStudio: 'کارڈ اسٹوڈیو', invoiceGenerator: 'انوائس جنریٹر', stylishText: 'خوب صورت اردو متن', nameArt: 'اردو نام آرٹ', whatsappMaker: 'واٹس ایپ اسٹیٹس میکر', instagramMaker: 'انسٹاگرام پوسٹ میکر', templates: 'ٹیمپلیٹس', qrGenerator: 'QR کوڈ بنائیں', textCleaner: 'اردو متن درست کریں', urduOcr: 'تصویر سے اردو متن', quran: 'قرآن آن لائن سیکھیں',
                eyebrow: 'رائٹ اردو ٹولز', description: 'اردو لکھنے، فارمیٹ کرنے اور شیئر کرنے کے لیے آسان اور نجی جگہ۔',
                local: 'آپ کے براؤزر میں چلتا ہے', noAccount: 'اکاؤنٹ کی ضرورت نہیں', tools: 'ٹولز', learn: 'سیکھیں اور دریافت کریں',
                about: 'رائٹ اردو کے بارے میں', privacyNote: 'آپ کی تحریر اسی براؤزر میں رہتی ہے، جب تک آپ اسے خود برآمد یا شیئر نہ کریں۔', made: 'دنیا بھر کے اردو لکھنے والوں کے لیے', transliteration: 'رومن اردو اور تحریر کی تبدیلی', fonts: 'اردو فونٹس کا موازنہ',
                note: '© رائٹ اردو۔ اردو لکھنے اور تخلیق کے مفت ٹولز۔'
            },
            header: { local: 'آپ کے براؤزر میں چلتا ہے', noAccount: 'اکاؤنٹ کی ضرورت نہیں', free: 'استعمال کے لیے مفت', privacy: 'رازداری پہلے · تیار ہونے پر برآمد یا شیئر کریں۔' },
            aria: { primary: 'بنیادی نیویگیشن', footer: 'فٹر نیویگیشن', switchUrdu: 'اردو میں تبدیل کریں', switchEnglish: 'انگریزی میں تبدیل کریں' },
            home: {
                startTyping: 'لکھنا شروع کریں', exploreTools: 'مزید ٹولز دیکھیں', learnHow: 'طریقہ کار جانیں',
                howEyebrow: 'اردو رسم الخط تک آسان راستہ', howTitle: 'طریقہ کار',
                stepOneTitle: 'انگریزی حروف میں لکھیں۔', stepOneCopy: 'اپنے مطلوبہ اردو الفاظ جانی پہچانی انگریزی حروف کی مدد سے لکھیں۔',
                stepTwoTitle: 'Space دبائیں۔', stepTwoCopy: 'مکمل ہونے والا ہر لفظ اردو رسم الخط میں بدل جاتا ہے اور متبادل الفاظ بھی دستیاب رہتے ہیں۔',
                stepThreeTitle: 'اپنی اردو تحریر کہیں بھی استعمال کریں۔', stepThreeCopy: 'متن کاپی، برآمد، فارمیٹ کریں، کارڈ ڈیزائن کریں، یا کسی دوسرے ٹول میں جاری رکھیں۔'
            },
            languageAction: 'English',
            ui: {
                'Copy text': 'متن کاپی کریں', Export: 'برآمد کریں', Share: 'شیئر کریں', More: 'مزید', Clear: 'صاف کریں',
                'Basic editor': 'بنیادی ایڈیٹر', 'Rich editor': 'رچ ایڈیٹر', Save: 'محفوظ کریں',
                'Save as text file': 'بطور متن محفوظ کریں', 'Text file': 'متنی فائل', 'Word document': 'ورڈ دستاویز',
                'PDF document': 'PDF دستاویز', 'PNG image': 'PNG تصویر', Print: 'پرنٹ', 'Typing help': 'ٹائپنگ مدد',
                'Font samples': 'فونٹ نمونے', Search: 'تلاش', Feedback: 'رائے', Documentation: 'دستاویزات',
                Features: 'خصوصیات', Tutorials: 'سبق', FAQ: 'سوالات', 'Editor formatting guide': 'ایڈیٹر فارمیٹنگ گائیڈ',
                'Privacy and terms': 'رازداری اور شرائط', Sitemap: 'سائٹ میپ', 'Why Write Urdu?': 'رائٹ اردو کیوں؟',
                'Learn Quran Online': 'قرآن آن لائن سیکھیں', 'Loading transliteration...': 'تحریر تبدیل ہو رہی ہے...',
                Filename: 'فائل کا نام', Restore: 'بحال کریں', 'Recent drafts': 'حالیہ مسودے', 'Clear history': 'تاریخچہ صاف کریں',
                'No saved drafts yet.': 'ابھی کوئی محفوظ مسودہ نہیں۔', 'Find & replace': 'تلاش اور تبدیلی', 'Focus mode': 'فوکس موڈ',
                'Insert Urdu comma': 'اردو کاما داخل کریں', 'Enter the text you want to find.': 'تلاش کے لیے متن درج کریں۔',
                'Replace all': 'سب تبدیل کریں', Discard: 'رد کریں', 'Import text': 'متن درآمد کریں', 'Clean spacing': 'فاصلہ درست کریں',
                'Drafts are saved only on this device': 'مسودے صرف اسی آلے پر محفوظ ہوتے ہیں', 'No saved drafts yet. Type something to create one.': 'ابھی کوئی محفوظ مسودہ نہیں۔ کچھ لکھیں تاکہ نیا مسودہ بن جائے۔',
                'Saved on this device': 'اسی آلے پر محفوظ ہے', 'Saved on this device at': 'اسی آلے پر محفوظ کیا گیا، وقت', 'No local draft': 'کوئی مقامی مسودہ نہیں',
                'Local saving unavailable': 'مقامی محفوظ کاری دستیاب نہیں', 'Draft could not be saved': 'مسودہ محفوظ نہیں ہو سکا', 'Saving locally…': 'مقامی طور پر محفوظ کیا جا رہا ہے…', 'Draft available to restore': 'بحال کرنے کے لیے مسودہ موجود ہے',
                'Your local draft has been restored.': 'آپ کا مقامی مسودہ بحال کر دیا گیا ہے۔', 'Local draft deleted.': 'مقامی مسودہ حذف کر دیا گیا ہے۔', 'Draft deleted from this device.': 'مسودہ اس آلے سے حذف کر دیا گیا ہے۔',
                'Recent draft restored successfully.': 'حالیہ مسودہ کامیابی سے بحال کر دیا گیا ہے۔', 'Draft history cleared from this device.': 'اس آلے سے مسودوں کا تاریخچہ صاف کر دیا گیا ہے۔', 'No English numerals found.': 'انگریزی اعداد نہیں ملے۔',
                'Spacing and Urdu punctuation cleaned.': 'فاصلہ اور اردو رموزِ اوقاف درست کر دیے گئے ہیں۔', 'Spacing was already clean.': 'فاصلہ پہلے ہی درست ہے۔', 'Enter text to find.': 'تلاش کے لیے متن درج کریں۔',
                'Draft saved locally on this device.': 'مسودہ اسی آلے پر مقامی طور پر محفوظ کر دیا گیا ہے۔', 'Draft name updated.': 'مسودے کا نام تبدیل کر دیا گیا ہے۔', 'Text file imported successfully.': 'متنی فائل کامیابی سے درآمد ہو گئی ہے۔', 'Text file could not be imported.': 'متنی فائل درآمد نہیں ہو سکی۔',
                'English numerals converted to Urdu numerals.': 'انگریزی اعداد اردو اعداد میں تبدیل کر دیے گئے ہیں۔', 'No matching text was found.': 'مطابق متن نہیں ملا۔',
                'Type some Urdu text before sharing.': 'شیئر کرنے سے پہلے کچھ اردو متن لکھیں۔', 'Text shared successfully.': 'متن کامیابی سے شیئر ہو گیا ہے۔', 'Urdu text copied to the clipboard.': 'اردو متن کلپ بورڈ پر کاپی ہو گیا ہے۔', 'Type some Urdu text before copying.': 'کاپی کرنے سے پہلے کچھ اردو متن لکھیں۔', 'Copy failed. Press and hold the text, then tap Copy.': 'کاپی نہیں ہو سکا۔ متن کو دبا کر رکھیں، پھر Copy پر ٹیپ کریں۔', 'Copy failed. Select the text and press Ctrl+C.': 'کاپی نہیں ہو سکا۔ متن منتخب کر کے Ctrl+C دبائیں۔', 'Tools': 'ٹولز', 'Writing tools': 'لکھنے کے ٹولز', 'Writing tools, drafts and editor options': 'لکھنے کے ٹولز، مسودے اور ایڈیٹر کے اختیارات', 'word': 'لفظ', 'words': 'الفاظ', 'character': 'حرف', 'characters': 'حروف', 'Sign in to save across devices': 'سائن ان کریں تاکہ ہر آلے پر محفوظ رہے', 'Sign in again to save across devices': 'ہر آلے پر محفوظ کرنے کے لیے دوبارہ سائن ان کریں', 'Not saved to your account': 'آپ کے اکاؤنٹ میں محفوظ نہیں', 'Saved to your account': 'آپ کے اکاؤنٹ میں محفوظ ہو گیا', 'Saving to your account…': 'آپ کے اکاؤنٹ میں محفوظ ہو رہا ہے…', 'Add some writing before saving to your account': 'اکاؤنٹ میں محفوظ کرنے سے پہلے کچھ لکھیں', 'Type something before saving to your account': 'اکاؤنٹ میں محفوظ کرنے سے پہلے کچھ لکھیں', 'This document changed on another device': 'یہ دستاویز کسی دوسرے آلے پر بدل گئی ہے', 'Account save paused — your local draft is safe': 'اکاؤنٹ میں محفوظ کرنا رک گیا ہے — آپ کا مقامی مسودہ محفوظ ہے', 'Changes saved on this device — account save pending': 'تبدیلیاں اس آلے پر محفوظ ہیں — اکاؤنٹ میں محفوظ ہونا باقی ہے', 'Saved document was not opened. Your current writing is unchanged.': 'محفوظ دستاویز نہیں کھلی۔ آپ کی موجودہ تحریر میں کوئی تبدیلی نہیں ہوئی۔', 'Opened from My Documents · Saved to your account': 'میری دستاویزات سے کھولی گئی · آپ کے اکاؤنٹ میں محفوظ', 'Save to my account': 'میرے اکاؤنٹ میں محفوظ کریں', 'Save now': 'ابھی محفوظ کریں', 'Saving…': 'محفوظ ہو رہا ہے…', 'Sign in': 'سائن ان کریں', 'Open account menu': 'اکاؤنٹ مینو کھولیں', 'Sign out': 'سائن آؤٹ', 'Create QR Code': 'QR کوڈ بنائیں', 'Publish to Urdu Writers': 'اردو رائٹرز پر شائع کریں', 'Basic Writer controls': 'بنیادی ایڈیٹر کے کنٹرول', 'Publish to the community': 'کمیونٹی میں شائع کریں', 'Write Urdu home': 'Write Urdu کا ہوم پیج', 'Input mode': 'تحریر کا طریقہ', 'The selected Urdu font could not be loaded in the editor. Your text has not been changed.': 'منتخب اردو فونٹ ایڈیٹر میں لوڈ نہیں ہو سکا۔ آپ کا متن تبدیل نہیں ہوا۔', 'Sharing was unavailable. You can copy the text instead.': 'شیئرنگ دستیاب نہیں۔ اس کے بجائے متن کاپی کریں۔', 'Sharing was blocked. Copy the text and share it manually.': 'شیئرنگ روک دی گئی۔ متن کاپی کر کے خود شیئر کریں۔',
                 Cancel: 'منسوخ کریں', Close: 'بند کریں', 'Got it': 'سمجھ گیا', 'Exit focus': 'فوکس سے باہر نکلیں', 'Install app': 'ایپ انسٹال کریں', Rename: 'نام بدلیں', Delete: 'حذف کریں', Preview: 'پیش نظارہ', Shortcuts: 'شارٹ کٹس', 'Keyboard shortcuts': 'کی بورڈ شارٹ کٹس', 'Convert English numerals to Urdu numerals': 'انگریزی اعداد کو اردو اعداد میں تبدیل کریں',
                'Insert Urdu full stop': 'اردو فل اسٹاپ داخل کریں', 'Insert Urdu question mark': 'اردو سوالیہ نشان داخل کریں',
                'Insert Urdu semicolon': 'اردو سیمی کولن داخل کریں'
            }
        }
    };

    var pageCopy = {
        '/': { title: ['Type Roman Urdu and convert it to Urdu script', 'آن لائن اردو لکھیں'], subtitle: ['Type Roman Urdu and convert it to Urdu in your browser', 'رومن اردو لکھیں اور اسے براؤزر میں اردو میں تبدیل کریں'], documentTitle: ['Write Urdu Online | Roman Urdu to Urdu Typing', 'آن لائن اردو لکھیں | رومن اردو سے اردو ٹائپنگ'] },
        '/index.html': { title: ['Type Roman Urdu and convert it to Urdu script', 'آن لائن اردو لکھیں'], subtitle: ['Type Roman Urdu and convert it to Urdu in your browser', 'رومن اردو لکھیں اور اسے براؤزر میں اردو میں تبدیل کریں'], documentTitle: ['Write Urdu Online | Roman Urdu to Urdu Typing', 'آن لائن اردو لکھیں | رومن اردو سے اردو ٹائپنگ'] },
        '/urdu-editor.html': { title: ['Urdu Rich Text Editor', 'اردو رچ ٹیکسٹ ایڈیٹر'], subtitle: ['Write, format and export Urdu documents online', 'آن لائن اردو دستاویز لکھیں، فارمیٹ کریں اور برآمد کریں'], documentTitle: ['Urdu Rich Text Editor | Type and Format Urdu Online', 'اردو رچ ٹیکسٹ ایڈیٹر | آن لائن اردو لکھیں'] },
        '/urdu-keyboard.html': { title: ['Urdu Keyboard', 'اردو کی بورڈ'], subtitle: ['Type Urdu directly—no installation required', 'براہِ راست اردو لکھیں—انسٹالیشن کی ضرورت نہیں'], documentTitle: ['Online Urdu Keyboard | Type Urdu in Your Browser', 'آن لائن اردو کی بورڈ | براؤزر میں اردو لکھیں'] },
        '/urdu-text-cleaner.html': { title: ['Fix broken or badly formatted Urdu text', 'خراب یا بے ترتیب اردو متن درست کریں'], documentTitle: ['Urdu Text Cleaner — Fix Spacing & Text Direction | WriteUrdu', 'اردو متن کی خالی جگہ اور سمت درست کریں | رائٹ اردو'] },
        '/urdu-ocr.html': { title: ['Turn an Urdu image into editable text', 'اردو تصویر کو قابل تدوین متن میں بدلیں'], documentTitle: ['Urdu Image to Text — Convert Screenshots & Photos | WriteUrdu', 'اردو تصویر سے قابل تدوین متن | رائٹ اردو'] },
        '/urdu-alphabet.html': { title: ['Urdu alphabet', 'اردو حروف تہجی'], subtitle: ['A practical guide to Urdu letters and writing direction', 'اردو حروف اور لکھنے کی سمت کا عملی رہنما'], documentTitle: ['Urdu Alphabet Guide | Letters and Writing Direction', 'اردو حروف تہجی | حروف اور لکھنے کی سمت'] },
        '/urdu-card-studio.html': { title: ['Urdu Card Studio', 'اردو کارڈ اسٹوڈیو'], subtitle: ['Design and download polished Urdu cards in your browser', 'براؤزر میں خوب صورت اردو کارڈ بنائیں اور ڈاؤن لوڈ کریں'], documentTitle: ['Urdu Card Studio | Design Urdu Cards Online', 'اردو کارڈ اسٹوڈیو | آن لائن اردو کارڈ بنائیں'] },
        '/urdu-whatsapp-status-maker.html': { title: ['Urdu WhatsApp Status Maker', 'اردو واٹس ایپ اسٹیٹس میکر'], subtitle: ['Create a status image and download it for manual upload', 'اسٹیٹس تصویر بنائیں اور خود اپ لوڈ کرنے کے لیے ڈاؤن لوڈ کریں'], documentTitle: ['Urdu WhatsApp Status Maker | Write Urdu', 'اردو واٹس ایپ اسٹیٹس میکر | رائٹ اردو'] },
        '/urdu-instagram-post-maker.html': { title: ['Urdu Instagram Post Maker', 'اردو انسٹاگرام پوسٹ میکر'], subtitle: ['Create and download an Urdu Instagram image', 'اردو انسٹاگرام تصویر بنائیں اور ڈاؤن لوڈ کریں'], documentTitle: ['Urdu Instagram Post Maker | Write Urdu', 'اردو انسٹاگرام پوسٹ میکر | رائٹ اردو'] },
        '/urdu-templates.html': { title: ['Urdu Template Library', 'اردو ٹیمپلیٹ لائبریری'], subtitle: ['Browse ready-made designs and open one in Card Studio', 'تیار شدہ ڈیزائن دیکھیں اور کارڈ اسٹوڈیو میں کھولیں'], documentTitle: ['Urdu Templates | Quote, Poetry and Social Designs', 'اردو ٹیمپلیٹس | اقتباس، شاعری اور سوشل ڈیزائن'] },
        '/qr-code-generator.html': { title: ['Free QR Code Generator', 'مفت QR کوڈ جنریٹر'], subtitle: ['Create a static QR code privately in your browser', 'اپنے براؤزر میں نجی طور پر جامد QR کوڈ بنائیں'], documentTitle: ['Free QR Code Generator | Create QR Codes Privately', 'مفت QR کوڈ جنریٹر | نجی طور پر QR کوڈ بنائیں'] },
        '/write-urdu-documentation.html': { title: ['Write Urdu, beautifully explained.', 'رائٹ اردو، آسان انداز میں'], lede: ['A clear guide to every writing path on the site—from typing Roman Urdu and converting it into Urdu to polishing, saving and sharing a finished piece.', 'اس ویب سائٹ پر اردو لکھنے کے ہر طریقے کی واضح رہنمائی—رومن اردو کو اردو میں تبدیل کرنے سے لے کر متن کو سنوارنے، محفوظ کرنے اور شیئر کرنے تک۔'], documentTitle: ['Write Urdu Documentation | Roman Urdu, Keyboard and Rich Editor', 'رائٹ اردو دستاویزات | رومن اردو، کی بورڈ اور رچ ایڈیٹر'] },
        '/how-to-write-urdu-on-photo': { title: ['How to write Urdu text or poetry on a photo online', 'تصویر پر اردو متن یا شاعری آن لائن کیسے لکھیں'] },
        '/how-to-share-urdu-writing-online': { title: ['How to share Urdu writing online with a WriteUrdu link', 'WriteUrdu لنک کے ساتھ اردو تحریر آن لائن کیسے شیئر کریں'], documentTitle: ['How to Share Urdu Writing Online with a WriteUrdu Link', 'WriteUrdu لنک کے ساتھ اردو تحریر آن لائن شیئر کریں'] },
        '/write-urdu-features.html': { title: ['Write Urdu features and export options', 'رائٹ اردو کی خصوصیات اور برآمد کے اختیارات'], subtitle: ['Write, improve, save and share Urdu text', 'اردو متن لکھیں، بہتر بنائیں، محفوظ کریں اور شیئر کریں'], documentTitle: ['Write Urdu Features | Drafts, Import, Export and Share', 'رائٹ اردو خصوصیات | مسودے، درآمد، برآمد اور شیئرنگ'] },
        '/urdu-editor-features.html': { title: ['Urdu Rich Text Editor formatting guide', 'اردو رچ ٹیکسٹ ایڈیٹر فارمیٹنگ گائیڈ'], subtitle: ['Learn how to format, export and share polished Urdu documents', 'خوب صورت اردو دستاویزات کو فارمیٹ، برآمد اور شیئر کرنے کا طریقہ سیکھیں'], documentTitle: ['Urdu Editor Formatting Guide | Fonts, Colour and Size', 'اردو ایڈیٹر فارمیٹنگ گائیڈ | فونٹس، رنگ اور سائز'] },
        '/english-urdu-typing-tutorial.html': { title: ['Write Urdu video tutorials', 'رائٹ اردو ویڈیو اسباق'], subtitle: ['Short guides for transliteration, typing and formatting', 'تحریر کی تبدیلی، ٹائپنگ اور فارمیٹنگ کے مختصر رہنما'], documentTitle: ['Write Urdu Tutorials | Typing and Formatting Guides', 'رائٹ اردو اسباق | ٹائپنگ اور فارمیٹنگ رہنما'] },
        '/urdu-faq.html': { title: ['Frequently Asked Questions', 'اکثر پوچھے گئے سوالات'], documentTitle: ['Urdu FAQ | Language, Script and Hindi–Urdu Questions', 'اردو سوالات | زبان، رسم الخط اور ہندی اردو'] },
        '/why-write-urdu.html': { title: ['Why write Urdu online?', 'آن لائن اردو کیوں لکھیں؟'], documentTitle: ['Why Write Urdu? | Our Purpose', 'رائٹ اردو کیوں؟ | ہمارا مقصد'] },
        '/write-urdu-feedback.html': { title: ['Feedback and suggestions', 'رائے اور تجاویز'], subtitle: ['Help us improve Write Urdu for every writer', 'ہر لکھنے والے کے لیے رائٹ اردو بہتر بنانے میں ہماری مدد کریں'], documentTitle: ['Write Urdu Feedback and Suggestions', 'رائٹ اردو رائے اور تجاویز'] },
        '/write-urdu-privacy.html': { title: ['Terms of Service and Privacy Policy', 'استعمال کی شرائط اور رازداری کی پالیسی'], subtitle: ['Plain-language information about using this website', 'اس ویب سائٹ کے استعمال سے متعلق آسان معلومات'], documentTitle: ['Write Urdu Terms of Service and Privacy Policy', 'رائٹ اردو استعمال کی شرائط اور رازداری کی پالیسی'] },
        '/write-urdu-search.html': { title: ['Search Write Urdu', 'رائٹ اردو تلاش کریں'], documentTitle: ['Search Write Urdu Guides and Resources', 'رائٹ اردو رہنما اور وسائل تلاش کریں'] },
        '/write-urdu-sitemap.html': { title: ['Write Urdu Sitemap', 'رائٹ اردو سائٹ میپ'], subtitle: ['Editors, guides and information pages', 'ایڈیٹرز، رہنما اور معلوماتی صفحات'], documentTitle: ['Write Urdu Sitemap | Editors, Guides and Policies', 'رائٹ اردو سائٹ میپ | ایڈیٹرز، رہنما اور پالیسیاں'] }
    };

    Object.keys(pageCopy).forEach(function (path) {
        if (/\.html$/i.test(path)) pageCopy[path.replace(/\.html$/i, '')] = pageCopy[path];
    });

    function readLocale() {
        if (window.WriteUrduLocaleRoute && typeof window.WriteUrduLocaleRoute.locale === 'function') {
            return window.WriteUrduLocaleRoute.locale(window.location.pathname || '/');
        }
        var path = String(window.location.pathname || '/').replace(/\/+$/, '') || '/';
        return path === '/urdu' || path.indexOf('/urdu/') === 0 ? 'ur' : 'en';
    }

    function currentProductPath() {
        if (window.WriteUrduLocaleRoute && typeof window.WriteUrduLocaleRoute.productPath === 'function') {
            return window.WriteUrduLocaleRoute.productPath(window.location.pathname || '/');
        }
        return normalizedPath();
    }

    function counterpartHref(targetLocale) {
        if (window.WriteUrduLocaleRoute && typeof window.WriteUrduLocaleRoute.counterpart === 'function') {
            var exact = window.WriteUrduLocaleRoute.counterpart(window.location.pathname || '/', targetLocale);
            if (exact) return exact;
        }
        return targetLocale === 'ur' ? '/urdu/' : currentProductPath();
    }

    function preserveLocaleNavigationText() {
        var path = currentProductPath();
        var editor = path === '/' ? document.getElementById('transliterateTextarea') : path === '/urdu-keyboard' ? document.getElementById('write') : null;
        if (!editor || !editor.value) return;
        try {
            window.sessionStorage.setItem(LOCALE_TRANSFER_KEY, JSON.stringify({ productPath: path, value: editor.value, at: Date.now() }));
        } catch (error) { }
    }

    function restoreLocaleNavigationText() {
        var raw;
        try { raw = window.sessionStorage.getItem(LOCALE_TRANSFER_KEY); } catch (error) { return; }
        if (!raw) return;
        try {
            var payload = JSON.parse(raw);
            if (!payload || payload.productPath !== currentProductPath() || Date.now() - Number(payload.at || 0) > 5 * 60 * 1000) return;
            var editor = payload.productPath === '/' ? document.getElementById('transliterateTextarea') : payload.productPath === '/urdu-keyboard' ? document.getElementById('write') : null;
            if (editor && !editor.value) {
                editor.value = String(payload.value || '');
                editor.dispatchEvent(new Event('input', { bubbles: true }));
            }
            window.sessionStorage.removeItem(LOCALE_TRANSFER_KEY);
        } catch (error) { }
    }

    function translation(key, fallback) {
        var value = dictionary[currentLocale];
        key.split('.').forEach(function (part) { value = value && value[part]; });
        return value || fallback || key;
    }

    function translateUi(key, fallback) {
        var ui = dictionary[currentLocale] && dictionary[currentLocale].ui;
        return ui && ui[key] || fallback || key;
    }

    function normalizedPath() {
        if (window.WriteUrduLocaleRoute && typeof window.WriteUrduLocaleRoute.productPath === 'function') {
            return window.WriteUrduLocaleRoute.productPath(window.location.pathname || '/').toLowerCase();
        }
        var path = window.location.pathname.replace(/\/+$/, '') || '/';
        if (window.location.protocol === 'file:') path = '/' + path.split('/').pop();
        if (/\.html$/i.test(path)) path = path.slice(0, -5);
        // Until locale-route.js loads, an Urdu page's product path still drops the /urdu prefix, so the
        // language switch never points back at the Urdu page itself.
        path = path.replace(/^\/urdu(?=\/|$)/i, '') || '/';
        return path.toLowerCase();
    }

    function normalizeInternalLinks() {
        document.querySelectorAll('a[href]').forEach(function (link) {
            var href = link.getAttribute('href');
            if (!href || /^(?:[a-z]+:|\/\/|#)/i.test(href)) return;
            var match = href.match(/^([^?#]*?)([?#].*)?$/);
            if (!match || !/\.html$/i.test(match[1])) return;
            var route = match[1].replace(/\.html$/i, '');
            link.setAttribute('href', route === 'index' ? '/' : '/' + route.replace(/^\/+/, '') + (match[2] || ''));
        });
    }

    document.addEventListener('write-urdu:content-applied', normalizeInternalLinks);

    function isActive(link, path) {
        var candidates = link.match || [link.href];
        return candidates.some(function (candidate) {
            var candidatePath = candidate.charAt(0) === '/' ? candidate : '/' + candidate;
            return candidatePath.toLowerCase() === path;
        });
    }

    function addStylesheet() {
        if (document.querySelector('link[href$="css/site-header.css"]')) return;
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = '/css/site-header.css';
        link.setAttribute('data-write-urdu-header', '');
        document.head.appendChild(link);
    }

    function ensureUrduFonts() {
        if (document.querySelector('link[data-write-urdu-fonts], link[href*="fonts.googleapis.com"]')) return;
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Lateef:wght@400;700&family=Noto+Naskh+Arabic:wght@400;500;600;700&family=Noto+Nastaliq+Urdu:wght@400;500;600;700&family=Scheherazade+New:wght@400;700&family=Tajawal:wght@400;500;700&display=swap';
        link.setAttribute('data-write-urdu-fonts', '');
        document.head.appendChild(link);
    }

    function ensureBrandFavicon() {
        if (document.querySelector('link[data-write-urdu-favicon]')) return;
        var favicon = document.createElement('link');
        favicon.rel = 'icon';
        favicon.type = 'image/png';
        favicon.sizes = '192x192';
        favicon.href = '/image/logo10.png';
        favicon.setAttribute('data-write-urdu-favicon', '');
        document.head.appendChild(favicon);
    }

    function renderFooter() {
        var footer = document.querySelector('footer');
        if (!footer) return;
        footer.classList.add('wu-footer');
        footer.setAttribute('data-write-urdu-footer', '');
        footer.innerHTML =
            '<div class="wu-footer-glow" aria-hidden="true"></div>' +
            '<div class="wu-footer-inner">' +
                '<div class="wu-footer-main">' +
                    '<div class="wu-footer-brand-column">' +
                        '<a class="wu-footer-brand" href="/" aria-label="Write Urdu home">' +
                            '<img src="/image/logo10.png" alt="" width="44" height="44">' +
                            '<span data-wu-i18n-key="brand">Write Urdu</span>' +
                        '</a>' +
                        '<p class="wu-footer-eyebrow" data-wu-i18n-key="footer.eyebrow">WRITE URDU TOOLS</p>' +
                        '<p class="wu-footer-description" data-wu-i18n-key="footer.description">A simple, private space to type, format, and share Urdu online.</p>' +
                        '<div class="wu-footer-trust" aria-label="Write Urdu benefits">' +
                            '<span><span class="wu-footer-trust-icon" aria-hidden="true">✓</span><span data-wu-i18n-key="footer.local">Runs in your browser</span></span>' +
                            '<span><span class="wu-footer-trust-icon" aria-hidden="true">✓</span><span data-wu-i18n-key="footer.noAccount">No account required</span></span>' +
                            '<span><span class="wu-footer-trust-icon" aria-hidden="true">✓</span><span data-wu-i18n-key="header.free">Free to use</span></span>' +
                        '</div>' +
                    '</div>' +
                    '<nav class="wu-footer-links wu-footer-nav" aria-label="Footer navigation">' +
                        '<div class="wu-footer-group">' +
                            '<h2 data-wu-i18n-key="footer.tools">Tools</h2>' +
                            '<a href="/" data-wu-i18n-key="footer.home">Write Urdu</a>' +
                            '<a href="/urdu-editor" data-wu-i18n-key="nav.editor">Rich Text Editor</a>' +
                            '<a href="/urdu-keyboard" data-wu-i18n-key="nav.keyboard">Urdu Keyboard</a>' +
                            '<a href="/urdu-text-cleaner" data-wu-i18n-key="footer.textCleaner">Fix Urdu Text</a>' +
                            '<a href="/urdu-ocr" data-wu-i18n-key="footer.urduOcr">Image to Urdu Text</a>' +
                            '<a href="/urdu-card-studio" data-wu-i18n-key="footer.cardStudio">Card Studio</a>' +
                            '<a href="/urdu-invoice-generator" data-wu-i18n-key="footer.invoiceGenerator">Invoice Generator</a>' +
                            '<a href="/stylish-urdu-text-generator" data-wu-i18n-key="footer.stylishText">Stylish Urdu Text</a>' +
                            '<a href="/urdu-name-art-maker" data-wu-i18n-key="footer.nameArt">Urdu Name Art</a>' +
                            '<a href="/urdu-whatsapp-status-maker" data-wu-i18n-key="nav.whatsappMaker">WhatsApp Status Maker</a>' +
                            '<a href="/urdu-instagram-post-maker" data-wu-i18n-key="nav.instagramMaker">Instagram Post Maker</a>' +
                            '<a href="/urdu-templates" data-wu-i18n-key="footer.templates">Templates</a>' +
                            '<a href="/qr-code-generator" data-wu-i18n-key="footer.qrGenerator">QR Code Generator</a>' +
                        '</div>' +
                        '<div class="wu-footer-group">' +
                            '<h2 data-wu-i18n-key="footer.learn">Learn and explore</h2>' +
                            '<a href="/urdu-alphabet" data-wu-i18n-key="nav.alphabet">Urdu Alphabet</a>' +
                            '<a href="/urdu-faq" data-wu-i18n-key="footer.faq">FAQ</a>' +
                            '<a href="/write-urdu-documentation" data-wu-i18n-key="footer.documentation">Documentation</a>' +
                            '<a href="/write-urdu-features" data-wu-i18n-key="footer.features">Features</a>' +
                            '<a href="/urdu-editor-features" data-wu-i18n-key="footer.formatting">Editor formatting guide</a>' +
                            '<a href="/english-urdu-typing-tutorial" data-wu-i18n-key="footer.tutorials">Tutorials</a>' +
                            '<a href="/how-to-share-urdu-writing-online" data-wu-i18n-key="nav.shareGuide">Share Urdu Guide</a>' +
                            '<a href="/roman-urdu-transliteration" data-wu-i18n-key="footer.transliteration">Roman Urdu to Urdu converter</a>' +
                            '<a href="/urdu-fonts-nastaliq-vs-naskh" data-wu-i18n-key="footer.fonts">Urdu font comparison</a>' +
                        '</div>' +
                        '<div class="wu-footer-group">' +
                            '<h2 data-wu-i18n-key="footer.about">About Write Urdu</h2>' +
                            '<a href="/why-write-urdu" data-wu-i18n-key="footer.why">Why Write Urdu?</a>' +
                            '<a href="/write-urdu-feedback" data-wu-i18n-key="nav.feedback">Feedback</a>' +
                            '<a href="/write-urdu-search" data-wu-i18n-key="footer.search">Search</a>' +
                            '<a href="/write-urdu-sitemap" data-wu-i18n-key="footer.sitemap">Sitemap</a>' +
                            '<a href="/write-urdu-privacy" data-wu-i18n-key="footer.privacy">Privacy and terms</a>' +
                            '<a href="https://www.onlinekidsmadrasa.com" target="_blank" rel="noopener noreferrer" data-wu-i18n-key="footer.quran">Learn Quran Online</a>' +
                        '</div>' +
                    '</nav>' +
                '</div>' +
                '<div class="wu-footer-privacy" data-wu-i18n-key="footer.privacyNote">Your writing stays in this browser unless you choose to export or share it.</div>' +
                '<div class="wu-footer-bottom">' +
                    '<p class="wu-footer-note" data-wu-i18n-key="footer.note">© Write Urdu. Free Urdu writing and creative tools.</p>' +
                    '<span class="wu-footer-made" data-wu-i18n-key="footer.made">Made for Urdu writers everywhere</span>' +
                '</div>' +
            '</div>';
    }

    function renderHeaderAd(header) {
        if (!document.body.classList.contains('content-page') || document.querySelector('.wu-header-ad')) return;
        var adRegion = document.createElement('aside');
        adRegion.className = 'wu-header-ad';
        adRegion.setAttribute('aria-label', 'Advertisement');
        adRegion.innerHTML = '<ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-4727847909946286" data-ad-slot="8323789671" data-ad-format="auto" data-full-width-responsive="true"></ins>';
        header.insertAdjacentElement('afterend', adRegion);
    }

    function loadAds() {
        if (window.WriteUrduAds || document.querySelector('script[src="js/ads.js"], script[src="/js/ads.js"]')) return;
        var ads = document.createElement('script');
        ads.src = '/js/ads.js';
        ads.defer = true;
        document.head.appendChild(ads);
    }

    function loadContentLocale() {
        if (document.querySelector('script[src="js/content-locale.js"]')) return;
        var script = document.createElement('script');
        script.src = '/js/content-locale.js';
        script.defer = true;
        document.head.appendChild(script);
    }

    function setupProgressiveWebApp() {
        if (!document.querySelector('link[rel="manifest"]')) {
            var manifest = document.createElement('link');
            manifest.rel = 'manifest';
            manifest.href = '/manifest.webmanifest';
            document.head.appendChild(manifest);
        }
        if (!document.querySelector('meta[name="theme-color"]')) {
            var theme = document.createElement('meta');
            theme.name = 'theme-color';
            theme.content = '#0a2a1b';
            document.head.appendChild(theme);
        }
        if (window.location.protocol !== 'file:' && 'serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () { document.body.classList.add('pwa-unavailable'); });
        }
        window.addEventListener('beforeinstallprompt', function (event) {
            event.preventDefault();
            deferredInstallPrompt = event;
            var button = document.querySelector('[data-wu-install]');
            if (button) button.hidden = false;
        });
        window.addEventListener('appinstalled', function () {
            deferredInstallPrompt = null;
            var button = document.querySelector('[data-wu-install]');
            if (button) button.hidden = true;
        });
        document.addEventListener('click', function (event) {
            var button = event.target.closest('[data-wu-install]');
            if (!button || !deferredInstallPrompt) return;
            deferredInstallPrompt.prompt();
            deferredInstallPrompt.userChoice.finally(function () { deferredInstallPrompt = null; button.hidden = true; });
        });
    }

    function normalizePageTitle() {
        if (document.body.classList.contains('documentation-page')) return;
        var title = document.querySelector('h1');
        if (!title) return;
        title.classList.add('wu-page-title');
        var subtitle = title.nextElementSibling;
        if (subtitle && (subtitle.matches('h4.small') || subtitle.classList.contains('page-intro'))) subtitle.classList.add('wu-page-subtitle');
    }

    function textWithoutIcons(element) {
        var clone = element.cloneNode(true);
        clone.querySelectorAll('i,svg,img').forEach(function (icon) { icon.remove(); });
        return clone.textContent.replace(/\s+/g, ' ').trim();
    }

    function setLabelPreservingIcon(element, label) {
        var icons = Array.prototype.slice.call(element.children).filter(function (child) { return /^(I|SVG|IMG)$/i.test(child.tagName); });
        var textNodes = Array.prototype.slice.call(element.childNodes).filter(function (node) { return node.nodeType === 3; });
        var current = textWithoutIcons(element);
        if (current === label) return;
        if (textNodes.length) {
            var target = textNodes.find(function (node) { return node.nodeValue.trim(); }) || textNodes[textNodes.length - 1];
            target.nodeValue = ' ' + label;
            textNodes.forEach(function (node) { if (node !== target && node.nodeValue.trim()) node.remove(); });
        } else if (element.children.length && !icons.length) return;
        else element.appendChild(document.createTextNode(' ' + label));
        if (!icons.length && element.textContent.trim() !== label) element.textContent = label;
    }

    function applyPageCopy() {
        // Pages without an explicit entry own their heading and title; falling
        // back to the homepage copy would overwrite them with the wrong H1.
        var copy = pageCopy[normalizedPath()];
        if (!copy) return;
        var title = document.querySelector('h1');
        if (title && copy.title && !title.hasAttribute('data-wu-l10n')) title.textContent = copy.title[currentLocale === 'ur' ? 1 : 0];
        var subtitle = title && title.nextElementSibling;
        if (subtitle && copy.subtitle && !subtitle.hasAttribute('data-wu-l10n') && (subtitle.matches('h4.small') || subtitle.classList.contains('page-intro'))) subtitle.textContent = copy.subtitle[currentLocale === 'ur' ? 1 : 0];
        var lede = document.querySelector('.docs-lede');
        if (lede && copy.lede && !lede.hasAttribute('data-wu-l10n')) lede.textContent = copy.lede[currentLocale === 'ur' ? 1 : 0];
        if (copy.documentTitle && !(currentLocale === 'ur' && window.WriteUrduLocaleRoute && window.WriteUrduLocaleRoute.locale(window.location.pathname) === 'ur')) document.title = copy.documentTitle[currentLocale === 'ur' ? 1 : 0];
    }

    function applyControlCopy() {
        var controls = document.querySelectorAll('button,summary,.btn,a[data-wu-sign-in]');
        controls.forEach(function (element) {
            if (element.hasAttribute('data-wu-language-toggle')) return;
            var ariaLabel = element.getAttribute('aria-label');
            if (ariaLabel && dictionary.en.ui[ariaLabel]) {
                element.setAttribute('data-wu-i18n-aria', ariaLabel);
                element.setAttribute('aria-label', translation('ui.' + ariaLabel, ariaLabel));
            } else {
                var ariaKey = element.getAttribute('data-wu-i18n-aria');
                if (ariaKey) element.setAttribute('aria-label', translation('ui.' + ariaKey, ariaKey));
            }
            var title = element.getAttribute('title');
            if (title && dictionary.en.ui[title]) {
                element.setAttribute('data-wu-i18n-title', title);
                element.setAttribute('title', translation('ui.' + title, title));
            } else {
                var titleKey = element.getAttribute('data-wu-i18n-title');
                if (titleKey) element.setAttribute('title', translation('ui.' + titleKey, titleKey));
            }
            var key = element.getAttribute('data-wu-i18n-control');
            var original = textWithoutIcons(element);
            if (!key && dictionary.en.ui[original]) { key = original; element.setAttribute('data-wu-i18n-control', key); }
            if (key && dictionary.en.ui[key]) setLabelPreservingIcon(element, translation('ui.' + key, key));
        });
        // Labels screen readers announce on regions, links, videos and fields, plus field hints.
        document.querySelectorAll('[aria-label],[data-wu-i18n-aria],[placeholder],[data-wu-i18n-placeholder]').forEach(function (element) {
            if (element.matches('button,summary,.btn,[data-wu-language-toggle]')) return;
            [['aria-label', 'data-wu-i18n-aria'], ['placeholder', 'data-wu-i18n-placeholder']].forEach(function (pair) {
                var value = element.getAttribute(pair[0]);
                var key = element.getAttribute(pair[1]);
                if (!key && value && dictionary.en.ui[value]) { key = value; element.setAttribute(pair[1], key); }
                if (!key) return;
                var label = translation('ui.' + key, key);
                if (value !== label) element.setAttribute(pair[0], label);
            });
        });
    }

    // Keyboard and screen-reader users reach the page content without tabbing
    // through the header. The link is off-screen until focused, so it never
    // changes layout. Target: main landmark, else the page heading.
    function renderSkipLink(header) {
        if (document.querySelector('.wu-skip-link')) return;
        var target = document.querySelector('main, [role="main"]') || document.querySelector('h1');
        if (!target) return;
        var link = document.createElement('a');
        link.className = 'wu-skip-link';
        link.href = '#' + (target.id || (target.id = 'wu-main-content'));
        link.setAttribute('data-wu-i18n-key', 'skipToContent');
        link.textContent = translation('skipToContent', 'Skip to main content');
        link.addEventListener('click', function (event) {
            event.preventDefault();
            if (!target.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) target.setAttribute('tabindex', '-1');
            target.focus({ preventScroll: false });
        });
        header.parentNode.insertBefore(link, header);
    }

    function applyLocale() {
        document.documentElement.lang = currentLocale;
        document.documentElement.dir = currentLocale === 'ur' ? 'rtl' : 'ltr';
        document.body.classList.toggle('locale-urdu', currentLocale === 'ur');
        document.querySelectorAll('[data-wu-i18n-key]').forEach(function (element) {
            var key = element.getAttribute('data-wu-i18n-key');
            var label = translation(key, element.textContent.trim());
            if (element.tagName === 'NAV') element.setAttribute('aria-label', label);
            else if (element.classList.contains('wu-footer-note')) element.textContent = label;
            else element.textContent = label;
        });
        document.querySelectorAll('.wu-primary-nav a').forEach(function (link) {
            var key = link.getAttribute('data-wu-i18n-key');
            if (key) link.textContent = translation(key, link.textContent.trim());
        });
        var brand = document.querySelector('.wu-brand strong');
        var tagline = document.querySelector('.wu-brand small');
        if (brand) brand.textContent = translation('brand', brand.textContent);
        if (tagline) tagline.textContent = translation('tagline', tagline.textContent);
        var primary = document.querySelector('.wu-primary-nav');
        if (primary) primary.setAttribute('aria-label', translation('aria.primary', 'Primary navigation'));
        var footer = document.querySelector('.wu-footer-links');
        if (footer) footer.setAttribute('aria-label', translation('aria.footer', 'Footer navigation'));
        var languageButton = document.querySelector('[data-wu-language-toggle]');
        if (languageButton) {
            languageButton.setAttribute('aria-label', currentLocale === 'ur' ? 'Switch to English' : 'Switch to Urdu');
            languageButton.setAttribute('href', counterpartHref(currentLocale === 'ur' ? 'en' : 'ur'));
            var languageLabel = languageButton.querySelector('[data-wu-language-label]');
            if (languageLabel) languageLabel.textContent = currentLocale === 'ur' ? 'English' : 'اردو';
        }
        var menuLabel = document.querySelector('.wu-menu-label');
        if (menuLabel) menuLabel.textContent = currentLocale === 'ur' ? 'مینو' : 'Menu';
        var menuToggle = document.querySelector('.wu-menu-toggle');
        if (menuToggle) menuToggle.setAttribute('aria-label', currentLocale === 'ur' ? 'مینو کھولیں' : 'Open menu');
        applyPageCopy();
        applyControlCopy();
        if (window.WriteUrduContentLocale && typeof window.WriteUrduContentLocale.apply === 'function') window.WriteUrduContentLocale.apply(currentLocale);
        normalizeInternalLinks();
        document.dispatchEvent(new CustomEvent('write-urdu:locale-change', { detail: { locale: currentLocale } }));
    }

    function changeLocale(locale) {
        var targetLocale = locale === 'ur' ? 'ur' : 'en';
        var target = counterpartHref(targetLocale);
        try { window.localStorage.setItem(LOCALE_KEY, targetLocale); } catch (error) { }
        preserveLocaleNavigationText();
        if (target && target !== window.location.pathname) window.location.assign(target);
    }

    function observeDynamicControls() {
        if (!window.MutationObserver || !document.body) return;
        var pending = false;
        new MutationObserver(function (mutations) {
            if (pending || !mutations.some(function (mutation) { return Array.prototype.some.call(mutation.addedNodes, function (node) { return node.nodeType === 1; }); })) return;
            pending = true;
            window.setTimeout(function () { pending = false; applyControlCopy(); }, 0);
        }).observe(document.body, { childList: true, subtree: true });
    }

    function renderHeader() {
        var oldNav = document.querySelector('nav.navbar, nav');
        if (!oldNav) return;
        var currentPath = normalizedPath();
        if (!['/', '/index.html', '/urdu-editor', '/urdu-editor.html', '/urdu-keyboard', '/urdu-keyboard.html'].includes(currentPath)) document.body.classList.add('content-page');
        document.querySelectorAll('a[target="_blank"]').forEach(function (link) { link.rel = 'noopener noreferrer'; });
        var path = currentPath;
        var header = document.createElement('header');
        header.className = 'wu-site-header';
        header.setAttribute('data-write-urdu-header', '');
        var primaryLinks = links.filter(function (item) { return item.key !== 'home' && !item.secondary && item.group !== 'create'; });
        var creativeLinks = links.filter(function (item) { return item.group === 'create'; });
        var secondaryLinks = links.filter(function (item) { return item.secondary; });
        var creativeActive = creativeLinks.some(function (item) { return isActive(item, path); });
        var secondaryActive = secondaryLinks.some(function (item) { return isActive(item, path); });
        function renderLink(item) {
            var active = isActive(item, path);
            return '<a href="' + item.href + '"' + (active ? ' class="is-active" aria-current="page"' : '') + '>' + navIcon(item.icon) + '<span data-wu-i18n-key="nav.' + item.key + '">' + item.label + '</span></a>';
        }
        header.innerHTML =
                '<div class="wu-header-inner">' +
                '<a class="wu-brand" href="/" aria-label="Write Urdu home"><img class="wu-brand-mark" src="/image/logo10.png" alt="" width="42" height="42"><span><strong data-wu-i18n-key="brand">Write Urdu</strong><small data-wu-i18n-key="tagline">Write Urdu, simply · English to Urdu typing</small></span></a>' +
                '<button class="wu-menu-toggle" type="button" aria-expanded="false" aria-controls="wu-primary-nav"><span class="wu-menu-icon" aria-hidden="true"></span><span class="wu-menu-label">Menu</span></button>' +
                '<nav class="wu-primary-nav" id="wu-primary-nav" aria-label="Primary navigation">' + primaryLinks.map(renderLink).join('') +
                    '<details class="wu-nav-more wu-nav-create"' + (creativeActive ? ' open' : '') + '><summary' + (creativeActive ? ' class="is-active"' : '') + '>' + navIcon('sparkle') + '<span data-wu-i18n-key="nav.create">Create</span><span aria-hidden="true">⌄</span></summary><div class="wu-nav-more-menu">' + creativeLinks.map(renderLink).join('') + '</div></details>' +
                    '<details class="wu-nav-more"' + (secondaryActive ? ' open' : '') + '><summary' + (secondaryActive ? ' class="is-active"' : '') + '>' + navIcon('book') + '<span data-wu-i18n-key="nav.more">More</span><span aria-hidden="true">⌄</span></summary><div class="wu-nav-more-menu">' + secondaryLinks.map(renderLink).join('') + '<a href="/write-urdu-feedback">' + navIcon('question') + '<span data-wu-i18n-key="nav.feedback">Feedback</span></a></div></details>' +
                '</nav>' +
                '<button class="wu-install-toggle" type="button" data-wu-install hidden>Install app</button>' +
                '<a class="wu-language-toggle" data-wu-language-toggle href="/urdu/" aria-label="Switch to Urdu"><span aria-hidden="true">文</span><span data-wu-language-label>اردو</span></a>' +
            '</div>' +
            '<div class="wu-header-trustbar" role="note" aria-label="Privacy and access information"><div class="wu-header-trustbar-inner"><span class="wu-header-trust-item"><span class="wu-header-trust-icon" aria-hidden="true">✓</span><span data-wu-i18n-key="header.local">Runs in your browser</span></span><span class="wu-header-trust-item"><span class="wu-header-trust-icon" aria-hidden="true">✓</span><span data-wu-i18n-key="header.noAccount">No account required</span></span><span class="wu-header-trust-item"><span class="wu-header-trust-icon" aria-hidden="true">✓</span><span data-wu-i18n-key="header.free">Free to use</span></span><span class="wu-header-privacy" data-wu-i18n-key="header.privacy">Your writing stays in this browser unless you choose to export or share it.</span></div></div>';

        var wrapper = oldNav.parentElement;
        oldNav.replaceWith(header);
        renderSkipLink(header);
        if (wrapper && wrapper.children.length === 1 && wrapper.firstElementChild === header) wrapper.classList.add('wu-header-wrapper');
        renderHeaderAd(header);
        loadAds();
        loadContentLocale();
        setupProgressiveWebApp();
        normalizePageTitle();
        renderFooter();
        applyLocale();
        restoreLocaleNavigationText();
        observeDynamicControls();

        var toggle = header.querySelector('.wu-menu-toggle');
        var nav = header.querySelector('.wu-primary-nav');
        var languageToggle = header.querySelector('[data-wu-language-toggle]');
        function closeMenu() { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); }
        function closeSecondaryMenus(target) { nav.querySelectorAll('.wu-nav-more[open]').forEach(function (menu) { if (!target || !menu.contains(target)) menu.removeAttribute('open'); }); }
        toggle.addEventListener('click', function () {
            var open = toggle.getAttribute('aria-expanded') === 'true';
            toggle.setAttribute('aria-expanded', String(!open));
            nav.classList.toggle('is-open', !open);
        });
        languageToggle.addEventListener('click', function () {
            try { window.localStorage.setItem(LOCALE_KEY, currentLocale === 'ur' ? 'en' : 'ur'); } catch (error) { }
            preserveLocaleNavigationText();
        });
        document.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeMenu(); });
        document.addEventListener('click', function (event) { if (!header.contains(event.target)) closeMenu(); else closeSecondaryMenus(event.target); });
        window.addEventListener('resize', function () { if (window.innerWidth >= 1281) { closeMenu(); closeSecondaryMenus(null); } });
    }

    window.WriteUrduLocale = {
        get: function () { return currentLocale; },
        set: changeLocale,
        apply: applyLocale,
        translateUi: translateUi,
        storageKey: LOCALE_KEY
    };

    if (!document.documentElement.lang) document.documentElement.lang = 'en';
    addStylesheet();
    ensureUrduFonts();
    ensureBrandFavicon();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderHeader);
    else renderHeader();
}());
